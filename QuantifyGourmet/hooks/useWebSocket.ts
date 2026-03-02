"use client";

import { useEffect, useRef, useCallback, useState } from 'react';
import { API_URL } from '@/lib/config';

const WS_URL = API_URL.replace('/api/v1', '/ws');

export type WebSocketTopic = 
  | 'mesa:estado' 
  | 'mesa:actualizada' 
  | 'mesa:nueva' 
  | 'mesa:eliminada'
  | 'mesa:reactivada'
  | 'pedido:nuevo' 
  | 'pedido:entregado'
  | 'pedido:anulado'
  | 'pedido:operativo_updated';

interface UseWebSocketProps {
  sedeId: string | null;
  onMessage: (topic: WebSocketTopic, message: any) => void;
  enabled?: boolean;
}

export function useWebSocket({ sedeId, onMessage, enabled = true }: UseWebSocketProps) {
  const clientRef = useRef<any>(null);
  const onMessageRef = useRef(onMessage);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  
  // Actualizar el ref de onMessage para evitar reconexiones innecesarias
  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);
  
  // Solo marcar como montado en el cliente
  useEffect(() => {
    setMounted(true);
  }, []);
  
  const connect = useCallback(async () => {
    // Solo ejecutar en el cliente y cuando esté montado
    if (!mounted || !sedeId || !enabled) return;
    
    try {
      // Importar módulos dinámicamente SOLO en el cliente
      const [{ Client }, SockJSModule] = await Promise.all([
        import('@stomp/stompjs'),
        import('sockjs-client')
      ]);
      
      const SockJS = SockJSModule.default || SockJSModule;
      
      // Desconectar cliente anterior si existe
      if (clientRef.current?.active) {
        clientRef.current.deactivate();
      }
      
      const client = new Client({
        webSocketFactory: () => new SockJS(WS_URL),
        reconnectDelay: 5000,
        heartbeatIncoming: 4000,
        heartbeatOutgoing: 4000,
        debug: (str) => {
          if (process.env.NODE_ENV === 'development') {
            console.log('STOMP:', str);
          }
        },
        
        onConnect: () => {
          console.log('✅ WebSocket conectado a sede:', sedeId);
          setConnected(true);
          setError(null);
          
          // Suscripciones a eventos de Mesas
          try {
            client.subscribe(`/topic/sede/${sedeId}/mesas/estado`, (msg: any) => {
              try {
                onMessageRef.current('mesa:estado', JSON.parse(msg.body));
              } catch (err) {
                console.error('Error parseando mesa:estado', err);
              }
            });
            
            client.subscribe(`/topic/sede/${sedeId}/mesas/actualizada`, (msg: any) => {
              try {
                onMessageRef.current('mesa:actualizada', JSON.parse(msg.body));
              } catch (err) {
                console.error('Error parseando mesa:actualizada', err);
              }
            });
            
            client.subscribe(`/topic/sede/${sedeId}/mesas/nueva`, (msg: any) => {
              try {
                onMessageRef.current('mesa:nueva', JSON.parse(msg.body));
              } catch (err) {
                console.error('Error parseando mesa:nueva', err);
              }
            });
            
            client.subscribe(`/topic/sede/${sedeId}/mesas/eliminada`, (msg: any) => {
              try {
                onMessageRef.current('mesa:eliminada', JSON.parse(msg.body));
              } catch (err) {
                console.error('Error parseando mesa:eliminada', err);
              }
            });
            
            client.subscribe(`/topic/sede/${sedeId}/mesas/reactivada`, (msg: any) => {
              try {
                onMessageRef.current('mesa:reactivada', JSON.parse(msg.body));
              } catch (err) {
                console.error('Error parseando mesa:reactivada', err);
              }
            });
            
            // Suscripciones a eventos de Pedidos
            client.subscribe(`/topic/sede/${sedeId}/pedidos`, (msg: any) => {
              try {
                onMessageRef.current('pedido:nuevo', JSON.parse(msg.body));
              } catch (err) {
                console.error('Error parseando pedido:nuevo', err);
              }
            });
            
            client.subscribe(`/topic/sede/${sedeId}/pedidos-entregados`, (msg: any) => {
              try {
                onMessageRef.current('pedido:entregado', JSON.parse(msg.body));
              } catch (err) {
                console.error('Error parseando pedido:entregado', err);
              }
            });
            
            client.subscribe(`/topic/sede/${sedeId}/pedidos-anulados`, (msg: any) => {
              try {
                onMessageRef.current('pedido:anulado', JSON.parse(msg.body));
              } catch (err) {
                console.error('Error parseando pedido:anulado', err);
              }
            });

            client.subscribe(`/topic/sede/${sedeId}/pedidos/operativos`, (msg: any) => {
              try {
                onMessageRef.current('pedido:operativo_updated', JSON.parse(msg.body));
              } catch (err) {
                console.error('Error parseando pedido:operativo_updated', err);
              }
            });
          } catch (subscribeError) {
            console.error('Error al suscribirse a topics:', subscribeError);
          }
        },
        
        onStompError: (frame) => {
          console.error('❌ Error STOMP:', frame.headers?.['message'] || 'Unknown error');
          setConnected(false);
          setError(frame.headers?.['message'] || 'Error de conexión WebSocket');
        },
        
        onWebSocketError: (event) => {
          // Mejorar logging del error
          const errorMsg = event instanceof ErrorEvent ? event.message : 'Desconocido';
          console.error('❌ Error WebSocket:', event, 'Mensaje:', errorMsg);
          setConnected(false);
          setError('Error de conexión WebSocket: ' + errorMsg);
        },
        
        onDisconnect: () => {
          console.log('🔌 WebSocket desconectado');
          setConnected(false);
        },
      });
      
      client.activate();
      clientRef.current = client;
    } catch (err: any) {
      console.error('Error al inicializar WebSocket:', err);
      setError('Error al cargar módulos WebSocket: ' + err.message);
    }
  }, [sedeId, enabled, onMessage, mounted]);
  
  useEffect(() => {
    if (mounted) {
      connect();
    }
    
    return () => {
      if (clientRef.current?.active) {
        console.log('🔌 Desactivando WebSocket...');
        try {
          clientRef.current.deactivate();
        } catch (err) {
          console.error('Error al desactivar WebSocket:', err);
        }
      }
    };
  }, [connect, mounted]);
  
  const disconnect = useCallback(() => {
    if (clientRef.current?.active) {
      try {
        clientRef.current.deactivate();
      } catch (err) {
        console.error('Error al desconectar:', err);
      }
    }
  }, []);
  
  return { 
    client: clientRef.current, 
    connected, 
    error,
    disconnect,
    reconnect: connect 
  };
}

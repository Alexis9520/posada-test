# 📘 Estándares de Desarrollo - QuantifyGourmet

> Guía rápida para mantener consistencia en el frontend.

## Estructura de Módulos

```
app/[ruta]/
├── page.tsx
├── components/
│   ├── index.ts
│   └── ComponentA.tsx
├── hooks/
│   └── use[Feature].ts
├── types/
│   └── [feature].types.ts
├── data/
│   └── mockData.ts
├── BACKEND_GUIDE.md
└── README.md
```

## Patrones Clave

### Hook Principal
```typescript
export function useFeature(options = { enableMock: true }) {
  const [data, setData] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  
  // Fetch con TODOs para backend
  const fetchData = useCallback(async () => {
    if (enableMock) {
      // Mock data
    } else {
      // TODO: fetch('/api/feature')
    }
  }, [])
  
  // Selectores memoizados
  const stats = useMemo(() => ({
    total: data.reduce((a, b) => a + b.amount, 0)
  }), [data])
  
  return { data, isLoading, stats }
}
```

### Colores Permitidos
```typescript
// ✅ Variables CSS del sistema
className="bg-card text-foreground border-border"

// ✅ Gradientes definidos
className="bg-gradient-to-r from-primary to-orange-500"

// ❌ NO hardcodear hex
className="bg-white text-[#A65F33]"
```

### Animaciones Estándar
```typescript
const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: { type: "spring", stiffness: 100 }
  }
}
```

## Referencias

| Módulo | Ruta | Qué muestra |
|--------|------|-------------|
| Dashboard | `app/dashboard/` | Gráficos, KPIs, filtros |
| Cashier | `app/cashier/` | 3 columnas, tabs, pagos |
| Waiter Sales | `app/admin/waiter-sales/` | Ranking, timeline, impresión |

## Skill Completo

Ver skill en: `~/.kimi/skills/quantify-gourmet-standards/SKILL.md`

## Comandos

```bash
npm run dev      # Desarrollo
npm run build    # Build producción
```

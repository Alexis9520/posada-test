package com.example.quantifygourmet.service

import com.example.quantifygourmet.dto.request.AddMenuItemRequest
import com.example.quantifygourmet.dto.request.CreateMenuFromPlantillaRequest
import com.example.quantifygourmet.dto.request.CreateMenuRequest
import com.example.quantifygourmet.dto.response.MenuItemResponse
import com.example.quantifygourmet.dto.response.MenuOperativoSedeResponse
import com.example.quantifygourmet.dto.response.MenuResponse
import com.example.quantifygourmet.dto.response.MenusOperativosDiaResponse
import com.example.quantifygourmet.dto.response.EstadoMenuDia
import com.example.quantifygourmet.entity.Menu
import com.example.quantifygourmet.entity.HistoricoPrecioMenuItem
import com.example.quantifygourmet.entity.MenuItem
import com.example.quantifygourmet.entity.Sede
import com.example.quantifygourmet.exception.BusinessException
import com.example.quantifygourmet.exception.ResourceNotFoundException
import com.example.quantifygourmet.repository.*
import com.example.quantifygourmet.security.SecurityUtils
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.math.BigDecimal
import java.time.Clock
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.util.*

@Service
class MenuService(
    private val menuRepository: MenuRepository,
    private val menuItemRepository: MenuItemRepository,
    private val menuPlantillaRepository: MenuPlantillaRepository,
    private val menuPlantillaItemRepository: MenuPlantillaItemRepository,
    private val sedeRepository: SedeRepository,
    private val productoRepository: ProductoRepository,
    private val usuarioRepository: UsuarioRepository,
    private val historicoPrecioMenuItemRepository: HistoricoPrecioMenuItemRepository,
    private val securityUtils: SecurityUtils,
    private val clock: Clock
) {

    @Transactional
    fun finalizarMenusVencidos(): Int {
        val hoy = LocalDate.now(clock)
        val ahora = LocalTime.now(clock)

        val menusVencidos = menuRepository.findAllByEstado(Menu.EstadoMenu.ACTIVO).filter { menu ->
            if (esSedePolleria(menu.sede)) {
                return@filter false
            }
            val fechaFin = menu.fechaFin ?: menu.fechaInicio
            fechaFin.isBefore(hoy) || (fechaFin.isEqual(hoy) && menu.horaFin.isBefore(ahora))
        }

        if (menusVencidos.isEmpty()) return 0

        menusVencidos.forEach { it.estado = Menu.EstadoMenu.FINALIZADO }
        menuRepository.saveAll(menusVencidos)
        return menusVencidos.size
    }

    @Transactional
    fun findBySede(sedeId: UUID): List<MenuResponse> {
        finalizarMenusVencidos()
        return menuRepository.findAllBySedeId(sedeId)
            .map { it.toResponse() }
    }

    @Transactional
    fun getMenusOperativosDelDia(): MenusOperativosDiaResponse {
        finalizarMenusVencidos()

        val hoy = LocalDate.now(clock)
        val ahora = LocalTime.now(clock)

        val sedes = sedeRepository.findAllByActivoTrue()
        val menuPorSede = sedes.map { sede ->
            val menusDelDia = menuRepository.findBySedeAndFecha(sede.id, hoy)
            val menuActivo = menusDelDia.firstOrNull {
                it.estado == Menu.EstadoMenu.ACTIVO && ahora >= it.horaInicio && ahora <= it.horaFin
            }

            val tieneBorrador = menusDelDia.any { it.estado == Menu.EstadoMenu.BORRADOR }

            val estadoMenuDia = when {
                menuActivo != null -> EstadoMenuDia.ACTIVO
                tieneBorrador -> EstadoMenuDia.SOLO_BORRADOR
                else -> EstadoMenuDia.SIN_MENU
            }

            MenuOperativoSedeResponse(
                sedeId = sede.id,
                sedeNombre = sede.nombre,
                estadoMenuDia = estadoMenuDia,
                menuActivo = menuActivo?.toResponse(),
                tieneBorrador = tieneBorrador
            )
        }

        return MenusOperativosDiaResponse(
            fecha = hoy,
            sedes = menuPorSede
        )
    }

    @Transactional
    fun findMenuActivo(sedeId: UUID): MenuResponse? {
        finalizarMenusVencidos()

        val hoy = LocalDate.now(clock)
        val ahora = LocalTime.now(clock)
        // Usamos la query personalizada del repositorio
        return menuRepository.findMenuActivo(sedeId, hoy, ahora)?.toResponse()
    }

    @Transactional
    fun findById(id: UUID): MenuResponse {
        finalizarMenusVencidos()
        return menuRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Menu", id.toString()) }
            .toResponse()
    }

    @Transactional
    fun create(request: CreateMenuRequest): MenuResponse {
        val sede = sedeRepository.findById(request.sedeId)
            .orElseThrow { ResourceNotFoundException("Sede", request.sedeId.toString()) }

        val userId = securityUtils.getCurrentUserId()
            ?: throw IllegalStateException("Usuario no autenticado")
        
        val usuario = usuarioRepository.findById(userId)
            .orElseThrow { ResourceNotFoundException("Usuario", userId.toString()) }

        if (esSedePolleria(sede)) {
            validarPrimerMenuPolleria(sede.id)

            val menuPolleria = Menu(
                sede = sede,
                nombre = request.nombre,
                fechaInicio = LocalDate.now(clock),
                fechaFin = null,
                horaInicio = LocalTime.MIN,
                horaFin = LocalTime.of(23, 59),
                tipo = Menu.TipoMenu.PERMANENTE,
                creadoPor = usuario,
                estado = Menu.EstadoMenu.ACTIVO,
                esDefault = true
            )
            return menuRepository.save(menuPolleria).toResponse()
        }

        validarMenuUnicoPorRango(sede.id, request.fechaInicio, request.fechaFin)

        val menu = Menu(
            sede = sede,
            nombre = request.nombre,
            fechaInicio = request.fechaInicio,
            fechaFin = request.fechaFin,
            horaInicio = request.horaInicio,
            horaFin = request.horaFin,
            tipo = Menu.TipoMenu.valueOf(request.tipo),
            creadoPor = usuario,
            estado = Menu.EstadoMenu.BORRADOR // Nace como borrador
        )
        // Set default manual
        menu.esDefault = request.esDefault

        return menuRepository.save(menu).toResponse()
    }

    @Transactional
    fun addItem(menuId: UUID, request: AddMenuItemRequest): MenuResponse {
        val menu = menuRepository.findById(menuId)
            .orElseThrow { ResourceNotFoundException("Menu", menuId.toString()) }

        validarMenuEditable(menu)

        val producto = productoRepository.findById(request.productoId)
            .orElseThrow { ResourceNotFoundException("Producto", request.productoId.toString()) }

        validarProductoPerteneceASedeDelMenu(menu, producto)

        val item = MenuItem(
            menu = menu,
            producto = producto,
            precioEspecial = request.precioEspecial,
            disponible = request.disponible,
            ordenVisual = request.ordenVisual,
            seccion = request.seccion
        )

        val savedItem = menuItemRepository.save(item)
        registrarCambioPrecioEspecial(
            item = savedItem,
            precioAnterior = null,
            precioNuevo = savedItem.precioEspecial,
            motivo = "Precio especial inicial"
        )
        
        return findById(menuId) // Retornamos el menú actualizado
    }

    @Transactional
    fun publicarMenu(id: UUID): MenuResponse {
        val menu = menuRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Menu", id.toString()) }

        if (esSedePolleria(menu.sede)) {
            throw BusinessException(
                "Las sedes POLLERIA mantienen su menu unico siempre ACTIVO. " +
                    "No se usa la accion Publicar; administre solo los items del menu."
            )
        }
        
        // Validar que no haya otro menú activo para esta sede en esta fecha
        validarMenuUnicoActivo(menu.sede.id, menu.fechaInicio, id)
        
        menu.estado = Menu.EstadoMenu.ACTIVO
        return menuRepository.save(menu).toResponse()
    }

    private fun validarMenuUnicoActivo(sedeId: UUID, fecha: LocalDate, menuIdOmitir: UUID? = null) {
        val menusActivos = menuRepository.findMenusActivosEnFecha(sedeId, fecha)
        val otrosActivos = if (menuIdOmitir != null) {
            menusActivos.filter { it.id != menuIdOmitir }
        } else {
            menusActivos
        }

        if (otrosActivos.isNotEmpty()) {
            throw BusinessException(
                "Ya existe un menú activo para la sede en la fecha $fecha. " +
                "Debe finalizar el menú actual antes de publicar uno nuevo."
            )
        }
    }

    private fun validarMenuUnicoPorRango(
        sedeId: UUID,
        fechaInicio: LocalDate,
        fechaFin: LocalDate? = null,
        menuIdOmitir: UUID? = null
    ) {
        val fechaFinReal = fechaFin ?: fechaInicio
        var fechaCursor = fechaInicio

        while (!fechaCursor.isAfter(fechaFinReal)) {
            val menusEnFecha = menuRepository.findBySedeAndFecha(sedeId, fechaCursor)
            val conflictos = if (menuIdOmitir != null) {
                menusEnFecha.filter { it.id != menuIdOmitir }
            } else {
                menusEnFecha
            }

            if (conflictos.isNotEmpty()) {
                throw BusinessException(
                    "Ya existe un menu para la sede en la fecha $fechaCursor. " +
                        "Use el menu existente para agregar platos y ajustar precios."
                )
            }

            fechaCursor = fechaCursor.plusDays(1)
        }
    }

    private fun validarMenuEditable(menu: Menu) {
        if (menu.estado == Menu.EstadoMenu.FINALIZADO) {
            throw BusinessException("El menu esta FINALIZADO y no admite cambios")
        }
    }

    private fun validarProductoPerteneceASedeDelMenu(menu: Menu, producto: com.example.quantifygourmet.entity.Producto) {
        val sedeCocinaProducto = producto.sedeCocina?.id
            ?: throw BusinessException(
                "El producto '${producto.nombre}' no tiene sede de cocina asignada. " +
                    "Debe tener sede_cocina_id y coincidir con la sede del menu."
            )

        if (sedeCocinaProducto != menu.sede.id) {
            throw BusinessException(
                "El producto '${producto.nombre}' pertenece a otra sede de cocina y no puede agregarse a este menu"
            )
        }
    }

    private fun esSedePolleria(sede: Sede): Boolean = sede.tipo == Sede.TipoSede.POLLERIA

    private fun validarPrimerMenuPolleria(sedeId: UUID) {
        if (menuRepository.existsBySedeId(sedeId)) {
            throw BusinessException(
                "La sede POLLERIA ya tiene su menu unico activo. " +
                    "Administre sus items para mantener la carta vigente."
            )
        }
    }

    private fun registrarCambioPrecioEspecial(
        item: MenuItem,
        precioAnterior: BigDecimal?,
        precioNuevo: BigDecimal?,
        motivo: String?
    ) {
        if (!precioEspecialCambio(precioAnterior, precioNuevo)) {
            return
        }

        val usuario = securityUtils.getCurrentUserId()?.let { usuarioRepository.findById(it).orElse(null) }
        val historico = HistoricoPrecioMenuItem(
            menuItem = item,
            precioEspecialAnterior = precioAnterior,
            precioEspecialNuevo = precioNuevo,
            motivoCambio = motivo,
            usuario = usuario,
            fechaCambio = LocalDateTime.now(clock)
        )
        historicoPrecioMenuItemRepository.save(historico)
    }

    private fun precioEspecialCambio(precioAnterior: BigDecimal?, precioNuevo: BigDecimal?): Boolean {
        if (precioAnterior == null && precioNuevo == null) return false
        if (precioAnterior == null || precioNuevo == null) return true
        return precioAnterior.compareTo(precioNuevo) != 0
    }
    
    @Transactional
    fun deleteItem(menuId: UUID, itemId: UUID): MenuResponse {
        val item = menuItemRepository.findById(itemId)
            .orElseThrow { ResourceNotFoundException("MenuItem", itemId.toString()) }

        if (item.menu.id != menuId) {
            throw IllegalArgumentException("El item no pertenece al menú especificado")
        }

        if (!esSedePolleria(item.menu.sede) && item.menu.estado != Menu.EstadoMenu.BORRADOR) {
            throw BusinessException("Solo se pueden eliminar items cuando el menú está en BORRADOR")
        }

        menuItemRepository.delete(item)
        return findById(menuId)
    }

    @Transactional
    fun findBySedeAndFecha(sedeId: UUID, fecha: LocalDate): List<MenuResponse> {
        finalizarMenusVencidos()
        return menuRepository.findBySedeAndFecha(sedeId, fecha)
            .map { it.toResponse() }
    }

    @Transactional
    fun findHistorial(sedeId: UUID, desde: LocalDate, hasta: LocalDate): List<MenuResponse> {
        finalizarMenusVencidos()
        return menuRepository.findHistorial(sedeId, desde, hasta)
            .map { it.toResponse() }
    }

    @Transactional
    fun createFromPlantilla(request: CreateMenuFromPlantillaRequest): MenuResponse {
        val sede = sedeRepository.findById(request.sedeId)
            .orElseThrow { ResourceNotFoundException("Sede", request.sedeId.toString()) }

        val plantilla = menuPlantillaRepository.findById(request.plantillaId)
            .orElseThrow { ResourceNotFoundException("Plantilla", request.plantillaId.toString()) }

        val userId = securityUtils.getCurrentUserId()
            ?: throw IllegalStateException("Usuario no autenticado")

        val usuario = usuarioRepository.findById(userId)
            .orElseThrow { ResourceNotFoundException("Usuario", userId.toString()) }

        if (esSedePolleria(sede)) {
            validarPrimerMenuPolleria(sede.id)

            val menuPolleria = Menu(
                sede = sede,
                plantilla = plantilla,
                nombre = plantilla.nombre,
                fechaInicio = LocalDate.now(clock),
                fechaFin = null,
                horaInicio = LocalTime.MIN,
                horaFin = LocalTime.of(23, 59),
                tipo = Menu.TipoMenu.PERMANENTE,
                creadoPor = usuario,
                estado = Menu.EstadoMenu.ACTIVO,
                esDefault = true
            )

            val savedMenu = menuRepository.save(menuPolleria)
            val plantillaItems = menuPlantillaItemRepository.findAllByPlantillaIdOrderByOrdenVisualAsc(plantilla.id)
            val menuItems = plantillaItems.map { plantillaItem ->
                validarProductoPerteneceASedeDelMenu(savedMenu, plantillaItem.producto)
                MenuItem(
                    menu = savedMenu,
                    producto = plantillaItem.producto,
                    precioEspecial = null,
                    disponible = true,
                    ordenVisual = plantillaItem.ordenVisual,
                    seccion = plantillaItem.seccion
                )
            }
            menuItemRepository.saveAll(menuItems)
            return findById(savedMenu.id)
        }

        val fechaInicio = request.fechaInicio ?: LocalDate.now(clock)
        val fechaFin = request.fechaFin ?: fechaInicio

        validarMenuUnicoPorRango(sede.id, fechaInicio, fechaFin)

        // Validar unicidad si se publica de inmediato
        if (request.publicarInmediatamente) {
            validarMenuUnicoActivo(sede.id, fechaInicio)
        }

        val menu = Menu(
            sede = sede,
            plantilla = plantilla,
            nombre = plantilla.nombre,
            fechaInicio = fechaInicio,
            fechaFin = fechaFin,
            horaInicio = request.horaInicio,
            horaFin = request.horaFin,
            tipo = Menu.TipoMenu.DIARIO,
            creadoPor = usuario,
            estado = if (request.publicarInmediatamente) Menu.EstadoMenu.ACTIVO else Menu.EstadoMenu.BORRADOR
        )

        val savedMenu = menuRepository.save(menu)

        // Copiar items de la plantilla
        val plantillaItems = menuPlantillaItemRepository.findAllByPlantillaIdOrderByOrdenVisualAsc(plantilla.id)
        val menuItems = plantillaItems.map { plantillaItem ->
            validarProductoPerteneceASedeDelMenu(savedMenu, plantillaItem.producto)

            MenuItem(
                menu = savedMenu,
                producto = plantillaItem.producto,
                precioEspecial = null, // Usar precio base por defecto
                disponible = true,
                ordenVisual = plantillaItem.ordenVisual,
                seccion = plantillaItem.seccion
            )
        }
        menuItemRepository.saveAll(menuItems)

        // Si se publica inmediatamente, finalizar menús anteriores del mismo día
        if (request.publicarInmediatamente) {
            val menusActivos = menuRepository.findMenusActivosEnFecha(sede.id, fechaInicio)
            menusActivos.forEach { menuAnterior ->
                if (menuAnterior.id != savedMenu.id) {
                    menuAnterior.estado = Menu.EstadoMenu.FINALIZADO
                    menuRepository.save(menuAnterior)
                }
            }
        }

        return findById(savedMenu.id)
    }

    @Transactional
    fun clonarMenu(id: UUID, nuevaFecha: LocalDate? = null): MenuResponse {
        val menuExistente = menuRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Menu", id.toString()) }

        if (esSedePolleria(menuExistente.sede)) {
            throw BusinessException(
                "Las sedes POLLERIA manejan un menu unico siempre ACTIVO. " +
                    "No se permite clonar menús."
            )
        }

        val userId = securityUtils.getCurrentUserId()
            ?: throw IllegalStateException("Usuario no autenticado")
        val usuario = usuarioRepository.findById(userId).orElseThrow()

        val fechaFinal = nuevaFecha ?: LocalDate.now(clock)

        validarMenuUnicoPorRango(menuExistente.sede.id, fechaFinal, fechaFinal)

        val nuevoMenu = Menu(
            sede = menuExistente.sede,
            plantilla = menuExistente.plantilla,
            nombre = "Copia de ${menuExistente.nombre}",
            fechaInicio = fechaFinal,
            fechaFin = fechaFinal,
            horaInicio = menuExistente.horaInicio,
            horaFin = menuExistente.horaFin,
            tipo = menuExistente.tipo,
            creadoPor = usuario,
            estado = Menu.EstadoMenu.BORRADOR
        )

        val savedMenu = menuRepository.save(nuevoMenu)

        // Clonar los items
        val itemsExistentes = menuItemRepository.findAllByMenuIdOrderByOrdenVisualAsc(id)
        val nuevosItems = itemsExistentes.map { item ->
            validarProductoPerteneceASedeDelMenu(savedMenu, item.producto)

            MenuItem(
                menu = savedMenu,
                producto = item.producto,
                precioEspecial = item.precioEspecial,
                disponible = true, // Por defecto disponible al iniciar el día
                ordenVisual = item.ordenVisual,
                seccion = item.seccion
            )
        }
        menuItemRepository.saveAll(nuevosItems)

        return findById(savedMenu.id)
    }

    @Transactional
    fun finalizarMenu(id: UUID): MenuResponse {
        val menu = menuRepository.findById(id)
            .orElseThrow { ResourceNotFoundException("Menu", id.toString()) }

        if (esSedePolleria(menu.sede)) {
            throw BusinessException(
                "No se puede finalizar el menu unico de una sede POLLERIA. " +
                    "Administre solo los items del menu activo."
            )
        }

        menu.estado = Menu.EstadoMenu.FINALIZADO
        return menuRepository.save(menu).toResponse()
    }

    @Transactional
    fun update(menuId: UUID, nombre: String?, fechaInicio: LocalDate?, fechaFin: LocalDate?,
               horaInicio: LocalTime?, horaFin: LocalTime?): MenuResponse {
        val menu = menuRepository.findById(menuId)
            .orElseThrow { ResourceNotFoundException("Menu", menuId.toString()) }

        if (esSedePolleria(menu.sede)) {
            throw BusinessException(
                "No se permite editar metadata del menu unico de POLLERIA. " +
                    "Use las acciones de items para operar en vivo."
            )
        }

        validarMenuEditable(menu)

        val nuevaFechaInicio = fechaInicio ?: menu.fechaInicio
        val nuevaFechaFin = fechaFin ?: menu.fechaFin
        if (nuevaFechaInicio != menu.fechaInicio || nuevaFechaFin != menu.fechaFin) {
            validarMenuUnicoPorRango(menu.sede.id, nuevaFechaInicio, nuevaFechaFin, menu.id)
        }

        nombre?.let { menu.nombre = it }
        fechaInicio?.let { menu.fechaInicio = it }
        fechaFin?.let { menu.fechaFin = it }
        horaInicio?.let { menu.horaInicio = it }
        horaFin?.let { menu.horaFin = it }

        return menuRepository.save(menu).toResponse()
    }

    @Transactional
    fun delete(menuId: UUID) {
        val menu = menuRepository.findById(menuId)
            .orElseThrow { ResourceNotFoundException("Menu", menuId.toString()) }

        if (esSedePolleria(menu.sede)) {
            throw BusinessException(
                "No se puede eliminar el menu unico de una sede POLLERIA. " +
                    "Mantenga el menu activo y gestione solo sus items."
            )
        }

        // Eliminar items primero
        menuItemRepository.deleteByMenuId(menuId)
        // Eliminar menú
        menuRepository.delete(menu)
    }

    // ==================== MÉTODOS PARA DRAG & DROP ====================

    @Transactional
    fun batchAddItems(menuId: UUID, requests: List<com.example.quantifygourmet.dto.request.MenuItemBatchDto>): MenuResponse {
        val menu = menuRepository.findById(menuId)
            .orElseThrow { ResourceNotFoundException("Menu", menuId.toString()) }

        validarMenuEditable(menu)

        // Obtener el orden visual máximo actual
        val itemsExistentes = menuItemRepository.findAllByMenuIdOrderByOrdenVisualAsc(menuId)
        var ordenActual = itemsExistentes.maxOfOrNull { it.ordenVisual }?.plus(1) ?: 0

        val nuevosItems = requests.map { request ->
            val producto = productoRepository.findById(request.productoId)
                .orElseThrow { ResourceNotFoundException("Producto", request.productoId.toString()) }

            validarProductoPerteneceASedeDelMenu(menu, producto)

            val ordenVisual = request.ordenVisual ?: ordenActual
            if (request.ordenVisual == null) {
                ordenActual += 1
            } else {
                ordenActual = maxOf(ordenActual, request.ordenVisual + 1)
            }

            MenuItem(
                menu = menu,
                producto = producto,
                precioEspecial = request.precioEspecial,
                disponible = request.disponible,
                ordenVisual = ordenVisual,
                seccion = request.seccion
            )
        }

        val savedItems = menuItemRepository.saveAll(nuevosItems)
        savedItems.forEach { savedItem ->
            registrarCambioPrecioEspecial(
                item = savedItem,
                precioAnterior = null,
                precioNuevo = savedItem.precioEspecial,
                motivo = "Precio especial inicial por carga masiva"
            )
        }
        return findById(menuId)
    }

    @Transactional
    fun updateItem(menuId: UUID, itemId: UUID, precioEspecial: java.math.BigDecimal?, disponible: Boolean?, seccion: String?): MenuResponse {
        val item = menuItemRepository.findById(itemId)
            .orElseThrow { ResourceNotFoundException("MenuItem", itemId.toString()) }

        if (item.menu.id != menuId) {
            throw IllegalArgumentException("El item no pertenece al menú especificado")
        }

        validarMenuEditable(item.menu)

        val precioAnterior = item.precioEspecial
        precioEspecial?.let { item.precioEspecial = it }
        disponible?.let { item.disponible = it }
        seccion?.let { item.seccion = it }

        menuItemRepository.save(item)
        if (precioEspecial != null) {
            registrarCambioPrecioEspecial(
                item = item,
                precioAnterior = precioAnterior,
                precioNuevo = item.precioEspecial,
                motivo = "Actualización de item"
            )
        }
        return findById(menuId)
    }

    @Transactional
    fun updatePrecioEspecial(menuId: UUID, itemId: UUID, precioEspecial: java.math.BigDecimal?, motivo: String? = null): MenuResponse {
        val item = menuItemRepository.findById(itemId)
            .orElseThrow { ResourceNotFoundException("MenuItem", itemId.toString()) }

        if (item.menu.id != menuId) {
            throw IllegalArgumentException("El item no pertenece al menú especificado")
        }

        validarMenuEditable(item.menu)

        val precioAnterior = item.precioEspecial
        item.precioEspecial = precioEspecial
        menuItemRepository.save(item)

        registrarCambioPrecioEspecial(
            item = item,
            precioAnterior = precioAnterior,
            precioNuevo = item.precioEspecial,
            motivo = motivo ?: "Cambio de precio especial"
        )

        return findById(menuId)
    }

    @Transactional
    fun updateDisponible(menuId: UUID, itemId: UUID, disponible: Boolean): MenuResponse {
        val item = menuItemRepository.findById(itemId)
            .orElseThrow { ResourceNotFoundException("MenuItem", itemId.toString()) }

        if (item.menu.id != menuId) {
            throw IllegalArgumentException("El item no pertenece al menú especificado")
        }

        validarMenuEditable(item.menu)

        item.disponible = disponible
        menuItemRepository.save(item)
        return findById(menuId)
    }

    @Transactional
    fun reordenarItems(menuId: UUID, ordenItems: List<com.example.quantifygourmet.dto.request.ItemOrdenDto>): MenuResponse {
        val menu = menuRepository.findById(menuId)
            .orElseThrow { ResourceNotFoundException("Menu", menuId.toString()) }

        validarMenuEditable(menu)

        // Validar que todos los items pertenezcan al menú
        val itemsExistentes = menuItemRepository.findAllByMenuId(menuId)
        val itemIdsExistentes = itemsExistentes.map { it.id }.toSet()

        ordenItems.forEach { orden ->
            if (!itemIdsExistentes.contains(orden.itemId)) {
                throw IllegalArgumentException("El item ${orden.itemId} no pertenece al menú especificado")
            }
        }

        // Actualizar orden visual y sección de cada item
        ordenItems.forEach { orden ->
            val item = itemsExistentes.find { it.id == orden.itemId }!!
            item.ordenVisual = orden.ordenVisual
            orden.seccion?.let { item.seccion = it }
        }

        menuItemRepository.saveAll(itemsExistentes)
        return findById(menuId)
    }

    // Mappers manuales (Extension Functions)
    private fun Menu.toResponse(): MenuResponse {
        // Obtenemos los items del repositorio porque no están mapeados en la entidad Menu (Lazy/Missing List)
        val itemsList = menuItemRepository.findAllByMenuIdOrderByOrdenVisualAsc(this.id)
            .map { it.toMenuItemResponse() }

        return MenuResponse(
            id = this.id,
            sedeId = this.sede.id,
            nombre = this.nombre,
            fechaInicio = this.fechaInicio,
            fechaFin = this.fechaFin,
            horaInicio = this.horaInicio,
            horaFin = this.horaFin,
            tipo = this.tipo.name,
            estado = this.estado.name,
            esDefault = this.esDefault,
            items = itemsList
        )
    }

    private fun MenuItem.toMenuItemResponse(): MenuItemResponse {
        return MenuItemResponse(
            id = this.id,
            productoId = this.producto.id,
            productoNombre = this.producto.nombre,
            precioBase = this.producto.precioVenta,
            precioEspecial = this.precioEspecial,
            precioFinal = this.precioEspecial ?: this.producto.precioVenta,
            disponible = this.disponible,
            seccion = this.seccion,
            ordenVisual = this.ordenVisual,
            imagenUrl = this.producto.imagenUrl
        )
    }
}

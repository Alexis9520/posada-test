package com.example.quantifygourmet.entity

import com.github.f4b6a3.uuid.UuidCreator
import jakarta.persistence.*
import org.hibernate.annotations.CreationTimestamp
import org.hibernate.annotations.UpdateTimestamp
import java.time.LocalDateTime
import java.util.*

/**
 * Entidad base con UUID v7 para ordenamiento temporal
 */
@MappedSuperclass
abstract class BaseEntity {

    @Id
    @Column(name = "id", updatable = false, nullable = false)
    open var id: UUID = UuidCreator.getTimeOrderedEpoch()

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    open var createdAt: LocalDateTime? = null

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    open var updatedAt: LocalDateTime? = null

    override fun equals(other: Any?): Boolean {
        if (this === other) return true
        if (other !is BaseEntity) return false
        return id == other.id
    }

    override fun hashCode(): Int {
        return id.hashCode()
    }
}

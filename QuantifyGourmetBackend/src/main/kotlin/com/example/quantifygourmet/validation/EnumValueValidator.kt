package com.example.quantifygourmet.validation

import jakarta.validation.ConstraintValidator
import jakarta.validation.ConstraintValidatorContext

class EnumValueValidator : ConstraintValidator<EnumValue, String> {
    private lateinit var acceptedValues: Set<String>
    private var ignoreCase: Boolean = true

    override fun initialize(constraintAnnotation: EnumValue) {
        ignoreCase = constraintAnnotation.ignoreCase
        acceptedValues = constraintAnnotation.enumClass.java.enumConstants
            .map { it.name }
            .toSet()
    }

    override fun isValid(value: String?, context: ConstraintValidatorContext): Boolean {
        if (value.isNullOrBlank()) return false

        return if (ignoreCase) {
            acceptedValues.any { it.equals(value, ignoreCase = true) }
        } else {
            acceptedValues.contains(value)
        }
    }
}

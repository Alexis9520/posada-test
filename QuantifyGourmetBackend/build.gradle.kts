import org.jetbrains.kotlin.gradle.dsl.JvmTarget
import org.jetbrains.kotlin.gradle.tasks.KotlinCompile

plugins {
    kotlin("jvm") version "2.2.21"
    kotlin("plugin.spring") version "2.2.21"
    kotlin("kapt") version "2.2.21"
    id("org.springframework.boot") version "3.4.2"
    id("io.spring.dependency-management") version "1.1.7"
    id("jacoco")
}

group = "com.example"
version = "0.0.1-SNAPSHOT"
description = "quantifyGourmet"

java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(21)
    }
}

repositories {
    mavenCentral()
}

dependencies {
    // ═══════════════════════════════════════════════════════
    // SPRING BOOT STARTERS
    // ═══════════════════════════════════════════════════════
    
    // Web - REST API
    implementation("org.springframework.boot:spring-boot-starter-web")
    
    // WebSocket - Comunicación en tiempo real
    implementation("org.springframework.boot:spring-boot-starter-websocket")
    
    // Seguridad - Autenticación y Autorización
    implementation("org.springframework.boot:spring-boot-starter-security")
    
    // Validación
    implementation("org.springframework.boot:spring-boot-starter-validation")
    
    // JPA - Persistencia
    implementation("org.springframework.boot:spring-boot-starter-data-jpa")
    
    // Actuator - Health checks y métricas
    implementation("org.springframework.boot:spring-boot-starter-actuator")
    
    // ═══════════════════════════════════════════════════════
    // BASE DE DATOS
    // ═══════════════════════════════════════════════════════
    
    // PostgreSQL Driver
    runtimeOnly("org.postgresql:postgresql")
    
    // Flyway - Migraciones de base de datos
    implementation("org.flywaydb:flyway-core")
    implementation("org.flywaydb:flyway-database-postgresql")
    
    // Redis - Cache distribuida
    implementation("org.springframework.boot:spring-boot-starter-data-redis")
    implementation("org.springframework.boot:spring-boot-starter-cache")
    
    // H2 - Base de datos en memoria para tests
    testImplementation("com.h2database:h2")
    
    // ═══════════════════════════════════════════════════════
    // SEGURIDAD - JWT
    // ═══════════════════════════════════════════════════════
    
    // JWT Implementation
    implementation("io.jsonwebtoken:jjwt-api:0.12.6")
    runtimeOnly("io.jsonwebtoken:jjwt-impl:0.12.6")
    runtimeOnly("io.jsonwebtoken:jjwt-jackson:0.12.6")
    
    // ═══════════════════════════════════════════════════════
    // DOCUMENTACIÓN - SWAGGER/OPENAPI
    // ═══════════════════════════════════════════════════════
    
    // SpringDoc OpenAPI
    implementation("org.springdoc:springdoc-openapi-starter-webmvc-ui:2.8.4")
    
    // ═══════════════════════════════════════════════════════
    // KOTLIN
    // ═══════════════════════════════════════════════════════
    
    implementation("org.jetbrains.kotlin:kotlin-reflect")
    implementation("com.fasterxml.jackson.module:jackson-module-kotlin")
    
    // ═══════════════════════════════════════════════════════
    // MAPEO Y UTILIDADES
    // ═══════════════════════════════════════════════════════
    
    // MapStruct - Mapeo de DTOs
    implementation("org.mapstruct:mapstruct:1.6.3")
    kapt("org.mapstruct:mapstruct-processor:1.6.3")
    
    // Lombok (para Java interop si es necesario)
    compileOnly("org.projectlombok:lombok")
    annotationProcessor("org.projectlombok:lombok")
    
    // UUID v7 - IDs ordenables temporalmente
    implementation("com.github.f4b6a3:uuid-creator:6.0.0")

    // PDF - Precuenta y comprobantes
    implementation("com.github.librepdf:openpdf:2.0.3")
    
    // ═══════════════════════════════════════════════════════
    // TESTING
    // ═══════════════════════════════════════════════════════
    
    // Spring Boot Test
    testImplementation("org.springframework.boot:spring-boot-starter-test")
    testImplementation("org.springframework.security:spring-security-test")
    
    // Kotlin Test
    testImplementation("org.jetbrains.kotlin:kotlin-test-junit5")
    testImplementation("org.jetbrains.kotlinx:kotlinx-coroutines-test")
    
    // TestContainers
    testImplementation("org.testcontainers:junit-jupiter")
    testImplementation("org.testcontainers:postgresql")
    
    // MockK - Mocking para Kotlin
    testImplementation("io.mockk:mockk:1.13.16")
    
    // REST Assured - Testing de APIs
    testImplementation("io.rest-assured:rest-assured")
    testImplementation("io.rest-assured:kotlin-extensions")
    
    // JUnit Platform
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

kotlin {
    compilerOptions {
        freeCompilerArgs.addAll("-Xjsr305=strict")
    }
}

tasks.withType<KotlinCompile> {
    compilerOptions {
        freeCompilerArgs.add("-Xjsr305=strict")
        jvmTarget.set(JvmTarget.JVM_21)
    }
}

tasks.withType<Test> {
    useJUnitPlatform()
    finalizedBy(tasks.jacocoTestReport)
}

// ═══════════════════════════════════════════════════════
// JACOCO - Cobertura de código
// ═══════════════════════════════════════════════════════
jacoco {
    toolVersion = "0.8.11"
}

tasks.jacocoTestReport {
    dependsOn(tasks.test)
    reports {
        xml.required.set(true)
        html.required.set(true)
    }
}

// ═══════════════════════════════════════════════════════
// TASK CUSTOM: Integration Tests
// ═══════════════════════════════════════════════════════
sourceSets {
    create("integrationTest") {
        kotlin {
            srcDir("src/integrationTest/kotlin")
        }
        resources {
            srcDir("src/integrationTest/resources")
        }
        compileClasspath += sourceSets["main"].output + sourceSets["test"].output
        runtimeClasspath += sourceSets["main"].output + sourceSets["test"].output
    }
}

configurations["integrationTestImplementation"].extendsFrom(configurations["testImplementation"])
configurations["integrationTestRuntimeOnly"].extendsFrom(configurations["testRuntimeOnly"])

tasks.register<Test>("integrationTest") {
    description = "Runs integration tests."
    group = "verification"
    testClassesDirs = sourceSets["integrationTest"].output.classesDirs
    classpath = sourceSets["integrationTest"].runtimeClasspath
    shouldRunAfter(tasks.test)
}

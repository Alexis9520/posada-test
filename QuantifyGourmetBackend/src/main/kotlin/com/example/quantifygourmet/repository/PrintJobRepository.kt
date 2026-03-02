package com.example.quantifygourmet.repository

import com.example.quantifygourmet.entity.PrintJob
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository
import java.util.UUID

@Repository
interface PrintJobRepository : JpaRepository<PrintJob, UUID>

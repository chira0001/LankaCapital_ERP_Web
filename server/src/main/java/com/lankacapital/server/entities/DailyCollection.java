package com.lankacapital.server.entities;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(
        name = "daily_collections",
        indexes = {
                @Index(name = "idx_daily_collections_paid_at", columnList = "paid_at"),
                @Index(
                        name = "idx_daily_collections_entered_by_paid_at_id",
                        columnList = "entered_by, paid_at, id"
                )
        }
)
@AllArgsConstructor
@NoArgsConstructor
@Data
public class DailyCollection {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne
    @JoinColumn(name = "loan_id")
    private Loan loan;

    private Integer installmentNumber;

    @Column(precision = 12, scale = 2)
    private BigDecimal paidAmount;

    @Column(columnDefinition = "TIMESTAMP DEFAULT CURRENT_TIMESTAMP")
    private LocalDateTime paidAt;

    @ManyToOne
    @JoinColumn(name = "entered_by")
    private Employee employee;

    @Column(precision = 12, scale = 2)
    private BigDecimal dueAmount = BigDecimal.valueOf(0);

    private Long updateStatus = 0L;
}
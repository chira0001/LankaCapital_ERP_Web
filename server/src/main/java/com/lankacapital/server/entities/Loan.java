package com.lankacapital.server.entities;

import com.fasterxml.jackson.annotation.JsonManagedReference;
import com.lankacapital.server.enums.LoanStatus;
import com.lankacapital.server.enums.LoanType;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "loans",
    indexes = {
        @Index(
            name = "idx_loans_file_number", columnList = "fileNumber")
            }
)
@AllArgsConstructor
@NoArgsConstructor
@Data
public class Loan {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true)
    private String fileNumber;

    @ManyToOne
    @JoinColumn(name = "customer_id")
    private Customer customer;

    @Column(precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(name = "interest_rate")
    private Double interestRate = (double) 0;

    @Column(precision = 12, scale = 2)
    private BigDecimal documentCharge = BigDecimal.valueOf(0);

    @Column(name = "installment")
    private Integer installment = 0;

    @Column(columnDefinition = "TIMESTAMP DEFAULT CURRENT_TIMESTAMP()")
    private LocalDateTime createdAt;

    private LocalDate endAt;

    @Enumerated(EnumType.STRING)
    private LoanStatus status=LoanStatus.PENDING;

    @Enumerated(EnumType.STRING)
    private LoanType loanType = LoanType.DAILY;

    @Column(length = 1000)
    private String decisionNote;

    private Long updateStatus = 0L;

    @ManyToOne
    @JoinColumn(name = "created_by")
    private Employee createdEmployee;

    @ManyToOne
    @JoinColumn(name = "updated_by")
    private Employee updatedEmployee;

    @ManyToOne
    @JoinColumn(name = "approved_by")
    private Employee approvedEmployee;

    @JsonManagedReference
    @OneToMany(mappedBy = "loan")
    private List<DailyCollection> dailyCollections;

    @PrePersist
    public void update(){
        this.createdAt = LocalDateTime.now();
        if(this.fileNumber == null){
            this.fileNumber = UUID.randomUUID().toString();
        }
        this.status = LoanStatus.PENDING;
    }

    @Column(name = "approved_at")
    private LocalDateTime approvedAt;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;
}

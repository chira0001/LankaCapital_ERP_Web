package com.lankacapital.server.repositories;

import com.lankacapital.server.dtos.LoanSummaryProjectionDto;
import com.lankacapital.server.entities.Customer;
import com.lankacapital.server.entities.Loan;
import com.lankacapital.server.enums.LoanStatus;
import com.lankacapital.server.enums.LoanType;
import com.lankacapital.server.queryProjectors.TotalIncomeProjection;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import com.lankacapital.server.enums.LoanStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Optional;

@Repository
public interface LoanRepository extends JpaRepository<Loan, Long> {
    List<Loan> findAllByCustomer(Customer customer);
    Boolean existsByFileNumber(String fileNumber);
    Optional<Loan> findByFileNumber(String fileNumber);

    @Query("SELECT s FROM Loan s WHERE s.fileNumber IN :fileNumber")
    List<Loan> findLoansByIds(@Param("fileNumber") List<String> fileNumber);
    List<Loan> findByStatus(LoanStatus status);
    long countByStatus(LoanStatus status);
    long countByStatusAndCompletedAtBetween(
            LoanStatus status,
            LocalDateTime start,
            LocalDateTime end
    );
    List<Loan> findByCreatedAtBetween(LocalDateTime start, LocalDateTime end);

    @Query("SELECT COALESCE(SUM(l.amount), 0) FROM Loan l")
    BigDecimal sumTotalLoanAmount();

    @Query("SELECT COALESCE(SUM(l.amount), 0) FROM Loan l WHERE l.status = 'ACTIVE'")
    BigDecimal sumOutstandingAmount();

    @Query("""
    SELECT COUNT(l) 
    FROM Loan l 
    WHERE l.customer.nic = :nic 
      AND (l.status IS NULL OR l.status IN :statuses)
    """)
    long countActiveLoans(
            @Param("nic") String nic,
            @Param("statuses") Collection<LoanStatus> statuses
    );

    List<Loan> findByLoanTypeOrderByIdDesc(LoanType loanType);

    @EntityGraph(attributePaths = {"customer", "approvedEmployee"})
    @Query("""
        select l from Loan l
        join l.customer c
        where l.status = :status
          and (
                :search is null or :search = '' or
                lower(l.fileNumber) like lower(concat('%', :search, '%')) or
                lower(c.name) like lower(concat('%', :search, '%')) or
                lower(c.nic) like lower(concat('%', :search, '%'))
          )
    """)
    Page<Loan> searchLoans(@Param("status") LoanStatus status,
                           @Param("search") String search,
                           Pageable pageable);

    @Query("""
    SELECT DISTINCT l
    FROM Loan l
    LEFT JOIN FETCH l.dailyCollections dc
    WHERE l.status = com.lankacapital.server.enums.LoanStatus.APPROVED
""")
    List<Loan> fetchApprovedLoansWithCollections();

    @EntityGraph(attributePaths = {
            "customer.role",
            "createdEmployee.role",
            "updatedEmployee.role",
            "approvedEmployee.role"
    })
    @Query("""
        select l
        from Loan l
        left join l.customer c
        where l.fileNumber is not null
          and (
                (:isReceptionist = true and l.fileNumber like '________-____-____-____-____________')
             or (:isReceptionist = false and l.fileNumber not like '________-____-____-____-____________')
          )
          and (
                :search is null or :search = '' or
                lower(l.fileNumber) like lower(concat('%', :search, '%')) or
                lower(c.nic) like lower(concat('%', :search, '%')) or
                lower(c.name) like lower(concat('%', :search, '%'))
          )
    """)
    Page<Loan> findLoansForRoleWithSearch(
            @Param("isReceptionist") boolean isReceptionist,
            @Param("search") String search,
            Pageable pageable
    );

    @Query("SELECT l FROM Loan l WHERE l.status = :status " +
            "AND l.loanType = :loanType " +
            "AND l.approvedAt IS NOT NULL " +
            "AND l.approvedAt <= :cutoffDateTime")
    List<Loan> findActiveLoansApprovedBefore(
            @Param("status") LoanStatus status,
            @Param("loanType") LoanType loanType,
            @Param("cutoffDateTime") LocalDateTime cutoffDateTime
    );

    default List<Loan> findActiveLoansStartedOnOrBefore(
            LoanStatus status,
            LoanType loanType,
            LocalDate cutoffDate
    ) {
        return findActiveLoansApprovedBefore(status, loanType, cutoffDate.atTime(LocalTime.MAX));
    }

    @Query("""
    SELECT 
        COALESCE(SUM(l.documentCharge),0) + 
        COALESCE(SUM((l.amount * l.interestRate)/100),0)
    FROM Loan l
    WHERE l.status = com.lankacapital.server.enums.LoanStatus.APPROVED
    AND l.createdAt BETWEEN :startPeriod AND :endPeriod
""")
    BigDecimal fetchApprovedLoansAndCreatedAtBetweenStartPeriodAndEndPeriod(
            @Param("startPeriod") LocalDateTime startPeriod,
            @Param("endPeriod") LocalDateTime endPeriod
    );

    @Query(value = """
        SELECT
            COALESCE(SUM(l.document_charge), 0) AS totDocumentCharge,
            COALESCE(SUM((l.amount * l.interest_rate) / 100), 0) AS totInterest,
            COALESCE(SUM(
                CASE
                    WHEN COALESCE(dc.total_paid, 0) < ((l.amount * l.interest_rate) / 100)
                        THEN COALESCE(dc.total_paid, 0)
                    ELSE ((l.amount * l.interest_rate) / 100)
                END
            ), 0) AS totInterestIncome
        FROM lankacapital.loans l
        LEFT JOIN (
            SELECT
                loan_id,
                SUM(paid_amount) AS total_paid
            FROM lankacapital.daily_collections
            GROUP BY loan_id
        ) dc ON l.id = dc.loan_id
        WHERE l.status = 'APPROVED'
        """, nativeQuery = true)
    TotalIncomeProjection fetchTotalIncome();

}

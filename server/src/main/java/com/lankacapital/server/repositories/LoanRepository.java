package com.lankacapital.server.repositories;

import com.lankacapital.server.dtos.LoanSummaryProjectionDto;
import com.lankacapital.server.entities.Customer;
import com.lankacapital.server.entities.Loan;
import com.lankacapital.server.enums.LoanStatus;
import com.lankacapital.server.enums.LoanType;
import com.lankacapital.server.queryProjectors.DashboardMonthlyLoanIncomeProjection;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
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
        left join l.createdEmployee e
        where l.fileNumber is not null
          and (
                (:isReceptionist = true and l.fileNumber like '________-____-____-____-____________')
             or (:isReceptionist = false and l.fileNumber not like '________-____-____-____-____________')
          )
          and (
                :search is null or :search = '' or
                lower(l.fileNumber) like lower(concat('%', :search, '%')) or
                lower(c.nic) like lower(concat('%', :search, '%')) or
                lower(c.name) like lower(concat('%', :search, '%')) or
                lower(e.firstName) like lower(concat('%', :search, '%')) or
                lower(e.lastName) like lower(concat('%', :search, '%')) or
                lower(concat(e.firstName, concat(' ', e.lastName))) like lower(concat('%', :search, '%')) or
                lower(cast(l.amount as string)) like lower(concat('%', :search, '%')) or
                lower(cast(l.createdAt as string)) like lower(concat('%', :search, '%'))
          )
          and (:status is null or l.status = :status)
    """)
    Page<Loan> findLoansForRoleWithFilters(
            @Param("isReceptionist") boolean isReceptionist,
            @Param("search") String search,
            @Param("status") LoanStatus status,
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
            YEAR(COALESCE(l.approved_at, l.created_at)) AS year,
            MONTH(COALESCE(l.approved_at, l.created_at)) AS month,
            COALESCE(SUM(l.document_charge), 0) AS documentCharge,
            COALESCE(SUM((l.amount * l.interest_rate) / 100), 0) AS interestIncome
        FROM loans l
        WHERE l.status = 'APPROVED'
          AND COALESCE(l.approved_at, l.created_at) >= :start
          AND COALESCE(l.approved_at, l.created_at) < :endExclusive
        GROUP BY
            YEAR(COALESCE(l.approved_at, l.created_at)),
            MONTH(COALESCE(l.approved_at, l.created_at))
        ORDER BY year, month
        """, nativeQuery = true)
    List<DashboardMonthlyLoanIncomeProjection> fetchApprovedLoanIncomeByMonth(
            @Param("start") LocalDateTime start,
            @Param("endExclusive") LocalDateTime endExclusive
    );

}

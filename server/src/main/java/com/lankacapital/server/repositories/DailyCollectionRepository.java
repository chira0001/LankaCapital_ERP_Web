package com.lankacapital.server.repositories;

import com.lankacapital.server.dtos.CollectionReqDto;
import com.lankacapital.server.dtos.LoanWeeklySummaryProjection;
import com.lankacapital.server.entities.DailyCollection;
import com.lankacapital.server.entities.Loan;
import com.lankacapital.server.enums.LoanStatus;
import com.lankacapital.server.enums.LoanType;
import com.lankacapital.server.repositories.Projections.LoanPaymentStatsProjection;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface DailyCollectionRepository extends JpaRepository<DailyCollection, UUID> {

    @EntityGraph(attributePaths = {"employee.role", "loan"})
    Page<DailyCollection> findByLoanFileNumberOrderByInstallmentNumberDescPaidAtDescIdDesc(
            String fileNumber,
            Pageable pageable
    );
    List<DailyCollection> findByPaidAtBetween(
            LocalDateTime start,
            LocalDateTime end
    );

    @Query("""
        select coalesce(sum(dc.paidAmount), 0)
        from DailyCollection dc
        where dc.paidAt between :start and :end
    """)
    BigDecimal sumPaidAmountByPaidAtBetween(
            @Param("start") LocalDateTime start,
            @Param("end") LocalDateTime end
    );

    @Query("""
        select dc.employee.id as officerId,
               dc.employee.firstName as firstName,
               dc.employee.lastName as lastName,
               dc.employee.email as email
        from DailyCollection dc
        where dc.paidAt between :start and :end
          and dc.employee is not null
        group by dc.employee.id, dc.employee.firstName, dc.employee.lastName, dc.employee.email
        order by dc.employee.firstName, dc.employee.lastName
    """)
    List<OfficerSummaryProjection> findOfficersWithCollectionsBetween(
            @Param("start") LocalDateTime start,
            @Param("end") LocalDateTime end
    );

    @EntityGraph(attributePaths = {
            "employee.role",
            "loan",
            "loan.customer.role",
            "loan.createdEmployee.role",
            "loan.updatedEmployee.role",
            "loan.approvedEmployee.role"
    })
    Page<DailyCollection> findDetailedByEmployee_IdAndPaidAtBetween(
            Long employeeId,
            LocalDateTime start,
            LocalDateTime end,
            Pageable pageable
    );

    Optional<DailyCollection> findFirstByLoan_FileNumberOrderByInstallmentNumberDesc(String fileNumber);

    Optional<DailyCollection> findFirstByLoan_IdAndInstallmentNumberOrderByPaidAtAsc(Long loanId, Integer installmentNumber);

    List<DailyCollection> findDailyCollectionByLoan_Id(Long loanId);

    @Query("""
        select dc.loan.id as loanId,
               coalesce(sum(dc.paidAmount), 0) as totalPaid,
               coalesce(sum(dc.dueAmount), 0) as totalDue
        from DailyCollection dc
        where dc.loan.id in :loanIds
        group by dc.loan.id
    """)
    List<LoanPaymentStatsProjection> fetchPaymentStats(@Param("loanIds") List<Long> loanIds);

    @EntityGraph(attributePaths = {"employee"})
    Page<DailyCollection> findByLoanIdOrderByInstallmentNumberAsc(Long loanId, Pageable pageable);

    @Query(value = """
        SELECT 
            l.file_number AS fileNumber,
            COALESCE(SUM(dc.paid_amount), 0) AS paidAmount,
            COALESCE(SUM(dc.due_amount), 0) AS dueAmount,
            dc.installment_number AS installmentNo,
            MAX(dc.paid_at) AS startedAt
        FROM daily_collections dc
        JOIN loans l ON dc.loan_id = l.id
        INNER JOIN (
            SELECT loan_id, MAX(installment_number) AS max_inst
            FROM daily_collections
            GROUP BY loan_id
        ) latest_inst 
          ON dc.loan_id = latest_inst.loan_id 
         AND dc.installment_number = latest_inst.max_inst
        WHERE l.loan_type = :loanType
          AND l.file_number IN (:fileNumbers)
        GROUP BY l.id, l.file_number, dc.installment_number
        ORDER BY l.id
    """, nativeQuery = true)
    List<LoanWeeklySummaryProjection> findWeeklyMaxInstallmentSummary(@Param("loanType") String loanType, @Param("fileNumbers") List<String> fileNumbers);

    @Query("SELECT COALESCE(MAX(c.installmentNumber), 0) FROM DailyCollection c WHERE c.loan.id = :loanId")
    Integer findMaxInstallmentNumberByLoanId(@Param("loanId") Long loanId);

    boolean existsByLoanIdAndPaidAtBetween(Long loanId, LocalDateTime start, LocalDateTime end);

    interface OfficerSummaryProjection {
        Long getOfficerId();

        String getFirstName();

        String getLastName();

        String getEmail();
    }
}

package com.lankacapital.server.repositories;

import com.lankacapital.server.dtos.AdminDto.WorksheetDtos.WorkingSheet.WorkingAdministrativeExpenseDto;
import com.lankacapital.server.entities.Employee;
import com.lankacapital.server.entities.AdministrativeExpense;
import com.lankacapital.server.enums.Request;
import com.lankacapital.server.queryProjectors.DashboardMonthlyExpenseProjection;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface AdministrativeExpenseRepository extends JpaRepository<AdministrativeExpense,Long> {
    List<AdministrativeExpense> findByRequestEmployee(Employee requestEmployee);
    List<AdministrativeExpense>findByRequest(Request request);
    boolean existsByAdministrativeExpenseCategory_Id(Integer categoryId);
    @Query("""
        SELECT expense
        FROM AdministrativeExpense expense
        WHERE (:requester = '' OR LOWER(CONCAT(
                    COALESCE(expense.requestEmployee.firstName, ''), ' ',
                    COALESCE(expense.requestEmployee.lastName, '')
                )) LIKE LOWER(CONCAT('%', :requester, '%')))
          AND (:startDate IS NULL OR expense.dateTime >= :startDate)
          AND (:endDate IS NULL OR expense.dateTime < :endDate)
        """)
    Page<AdministrativeExpense> findPageByRequesterAndDate(
            @Param("requester") String requester,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate,
            Pageable pageable
    );
//    List<AdministrativeExpense> findAllByRequestOrderByDateTimeDesc(Request request);

    @Query(value = """
        SELECT category_name, sum(amount)
        FROM administrative_expense
        JOIN administrative_expense_category ON administrative_expense.category_id = administrative_expense_category.id
        WHERE request = 'APPROVED'
          AND date_time BETWEEN :startPeriod AND :endPeriod
        GROUP BY category_id
        """, nativeQuery = true)
    List<WorkingAdministrativeExpenseDto> fetchApprovedAdministrativeExpenseAndDateTimeBetweenStartPeriodAndEndPeriod(
            @Param("startPeriod") LocalDate startPeriod,
            @Param("endPeriod") LocalDate endPeriod);

    @Query(value = "SELECT COALESCE(SUM(amount), 0) FROM administrative_expense WHERE request = 'APPROVED'", nativeQuery = true)
    BigDecimal fetchTotalAdminExpenses();

    @Query(value = """
        SELECT
            YEAR(date_time) AS year,
            MONTH(date_time) AS month,
            COALESCE(SUM(amount), 0) AS totalExpense
        FROM administrative_expense
        WHERE request = 'APPROVED'
          AND date_time >= :start
          AND date_time < :endExclusive
        GROUP BY YEAR(date_time), MONTH(date_time)
        ORDER BY year, month
        """, nativeQuery = true)
    List<DashboardMonthlyExpenseProjection> fetchApprovedExpensesByMonth(
            @Param("start") LocalDateTime start,
            @Param("endExclusive") LocalDateTime endExclusive
    );
}

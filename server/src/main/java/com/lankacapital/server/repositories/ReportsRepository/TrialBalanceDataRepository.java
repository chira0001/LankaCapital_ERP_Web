package com.lankacapital.server.repositories.ReportsRepository;

import com.lankacapital.server.entities.reports.TrialBalanceData;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import org.springframework.data.repository.query.Param;

@Repository
public interface TrialBalanceDataRepository extends JpaRepository<TrialBalanceData,Long> {

    List<TrialBalanceData> findByFinancialDateBetween(
            LocalDate start,
            LocalDate end
    );

    @Query(value = """
            SELECT COALESCE(SUM(
                CASE
                    WHEN transaction_type = 'DR' THEN amount
                    WHEN transaction_type = 'CR' THEN -amount
                    ELSE 0
                END
                ), 0)
            FROM trial_balance
            WHERE account_type = 'Assets' OR account_type = 'BankAccounts'
              AND financial_date >= :start
              AND financial_date <= :endExclusive
        """, nativeQuery = true)
    BigDecimal fetchTotalAssets(
            @Param("start") LocalDate start,
            @Param("endExclusive") LocalDate endExclusive
    );

    @Query(value = """
            SELECT COALESCE(SUM(
                CASE
                    WHEN transaction_type = 'CR' THEN amount
                    WHEN transaction_type = 'DR' THEN -amount
                    ELSE 0
                END
                ), 0)
            FROM trial_balance
            WHERE account_type = 'Liabilities'
              AND financial_date >= :start
              AND financial_date <= :endExclusive
        """, nativeQuery = true)
    BigDecimal fetchTotalLiabilities(
            @Param("start") LocalDate start,
            @Param("endExclusive") LocalDate endExclusive
    );
}

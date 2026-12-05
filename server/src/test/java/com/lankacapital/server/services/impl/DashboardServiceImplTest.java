package com.lankacapital.server.services.impl;

import com.lankacapital.server.dtos.FinancialDashboardDto;
import com.lankacapital.server.queryProjectors.DashboardMonthlyExpenseProjection;
import com.lankacapital.server.queryProjectors.DashboardMonthlyLoanIncomeProjection;
import com.lankacapital.server.repositories.AdministrativeExpenseRepository;
import com.lankacapital.server.repositories.LoanRepository;
import com.lankacapital.server.repositories.ReportsRepository.TrialBalanceDataRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class DashboardServiceImplTest {
    @Test
    void fiscalPeriodStartsOnAprilFirstOrThePreviousCalendarYear() {
        assertEquals(
                LocalDate.of(2026, 4, 1),
                DashboardServiceImpl.fiscalPeriodStart(LocalDate.of(2026, 4, 1))
        );
        assertEquals(
                LocalDate.of(2026, 4, 1),
                DashboardServiceImpl.fiscalPeriodStart(LocalDate.of(2027, 3, 31))
        );
        assertEquals(
                LocalDate.of(2025, 4, 1),
                DashboardServiceImpl.fiscalPeriodStart(LocalDate.of(2026, 3, 31))
        );
    }

    @Test
    void dashboardUsesApprovedLoanIncomeAndApprovedExpensesForFiscalYearToDate() {
        LoanRepository loanRepository = mock(LoanRepository.class);
        AdministrativeExpenseRepository expenseRepository = mock(AdministrativeExpenseRepository.class);
        TrialBalanceDataRepository trialBalanceRepository = mock(TrialBalanceDataRepository.class);

        LocalDate today = LocalDate.now();
        DashboardMonthlyLoanIncomeProjection loanIncome =
                mock(DashboardMonthlyLoanIncomeProjection.class);
        when(loanIncome.getYear()).thenReturn(today.getYear());
        when(loanIncome.getMonth()).thenReturn(today.getMonthValue());
        when(loanIncome.getDocumentCharge()).thenReturn(new BigDecimal("50.00"));
        when(loanIncome.getInterestIncome()).thenReturn(new BigDecimal("120.00"));
        when(loanRepository.fetchApprovedLoanIncomeByMonth(any(), any()))
                .thenReturn(List.of(loanIncome));

        DashboardMonthlyExpenseProjection expense =
                mock(DashboardMonthlyExpenseProjection.class);
        when(expense.getYear()).thenReturn(today.getYear());
        when(expense.getMonth()).thenReturn(today.getMonthValue());
        when(expense.getTotalExpense()).thenReturn(new BigDecimal("30.00"));
        when(expenseRepository.fetchApprovedExpensesByMonth(any(), any()))
                .thenReturn(List.of(expense));
        when(trialBalanceRepository.fetchTotalCapital(any(), any()))
                .thenReturn(new BigDecimal("500.00"));

        FinancialDashboardDto dashboard = new DashboardServiceImpl(
                loanRepository,
                expenseRepository,
                trialBalanceRepository
        ).getFinancialDashboard();

        assertEquals(new BigDecimal("170.00"), dashboard.getTotalIncome());
        assertEquals(new BigDecimal("30.00"), dashboard.getTotalExpense());
        assertEquals(new BigDecimal("140.00"), dashboard.getNetProfit());
        assertEquals(new BigDecimal("640.00"), dashboard.getNetWorth());
        assertEquals(DashboardServiceImpl.fiscalPeriodStart(today), dashboard.getFiscalPeriodStart());
        assertEquals(dashboard.getFiscalPeriodStart().plusYears(1).minusDays(1), dashboard.getFiscalPeriodEnd());
        assertEquals(today, dashboard.getAsOfDate());
        assertEquals(
                ChronoUnit.MONTHS.between(
                        YearMonth.from(dashboard.getFiscalPeriodStart()),
                        YearMonth.from(today)
                ) + 1,
                dashboard.getMonthlyData().size()
        );
        assertEquals("170.00", dashboard.getMonthlyData()
                .get(dashboard.getMonthlyData().size() - 1).getIncome().toPlainString());

        ArgumentCaptor<LocalDateTime> startCaptor = ArgumentCaptor.forClass(LocalDateTime.class);
        ArgumentCaptor<LocalDateTime> endCaptor = ArgumentCaptor.forClass(LocalDateTime.class);
        verify(loanRepository).fetchApprovedLoanIncomeByMonth(startCaptor.capture(), endCaptor.capture());
        assertEquals(dashboard.getFiscalPeriodStart().atStartOfDay(), startCaptor.getValue());
        assertEquals(today.plusDays(1).atStartOfDay(), endCaptor.getValue());
    }
}

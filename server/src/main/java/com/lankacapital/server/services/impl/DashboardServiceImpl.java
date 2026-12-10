package com.lankacapital.server.services.impl;

import com.lankacapital.server.dtos.FinancialDashboardDto;
import com.lankacapital.server.dtos.FinancialDashboardMonthDto;
import com.lankacapital.server.queryProjectors.DashboardMonthlyExpenseProjection;
import com.lankacapital.server.queryProjectors.DashboardMonthlyLoanIncomeProjection;
import com.lankacapital.server.repositories.AdministrativeExpenseRepository;
import com.lankacapital.server.repositories.LoanRepository;
import com.lankacapital.server.repositories.ReportsRepository.AssetsRegistryRepository;
import com.lankacapital.server.repositories.ReportsRepository.TrialBalanceDataRepository;
import com.lankacapital.server.services.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class DashboardServiceImpl implements DashboardService {

    private static final DateTimeFormatter MONTH_FORMAT =
            DateTimeFormatter.ofPattern("MMM yyyy", Locale.ENGLISH);

    private final LoanRepository loanRepository;
    private final AdministrativeExpenseRepository administrativeExpenseRepository;
    private final TrialBalanceDataRepository trialBalanceDataRepository;
    private final AssetsRegistryRepository assetsRegistryRepository;

    @Override
    public FinancialDashboardDto getFinancialDashboard() {
        LocalDate today = LocalDate.now();
        LocalDate periodStart = fiscalPeriodStart(today);
        LocalDate periodEndExclusive = periodStart.plusYears(1).minusDays(1);
        LocalDateTime startDateTime = periodStart.atStartOfDay();
        LocalDateTime endDateTime = periodEndExclusive.atStartOfDay();

        Map<YearMonth, BigDecimal> incomeByMonth = new HashMap<>();
        for (DashboardMonthlyLoanIncomeProjection projection :
                loanRepository.fetchApprovedLoanIncomeByMonth(startDateTime, endDateTime)) {
            YearMonth month = YearMonth.of(projection.getYear(), projection.getMonth());
            BigDecimal income = zeroIfNull(projection.getDocumentCharge())
                    .add(zeroIfNull(projection.getInterestIncome()));
            incomeByMonth.merge(month, income, BigDecimal::add);
        }

        Map<YearMonth, BigDecimal> expensesByMonth = new HashMap<>();
        for (DashboardMonthlyExpenseProjection projection :
                administrativeExpenseRepository.fetchApprovedExpensesByMonth(startDateTime, endDateTime)) {
            expensesByMonth.put(
                    YearMonth.of(projection.getYear(), projection.getMonth()),
                    zeroIfNull(projection.getTotalExpense())
            );
        }

        List<FinancialDashboardMonthDto> monthlyData = new ArrayList<>();
        BigDecimal totalIncome = BigDecimal.ZERO;
        BigDecimal totalExpense = BigDecimal.ZERO;
        BigDecimal cumulativeIncome = BigDecimal.ZERO;
        BigDecimal cumulativeExpense = BigDecimal.ZERO;
        BigDecimal cumulativeNetProfit = BigDecimal.ZERO;
        YearMonth currentMonth = YearMonth.from(today);

        for (YearMonth month = YearMonth.from(periodStart);
             !month.isAfter(currentMonth);
             month = month.plusMonths(1)) {
            BigDecimal income = incomeByMonth.getOrDefault(month, BigDecimal.ZERO);
            BigDecimal expense = expensesByMonth.getOrDefault(month, BigDecimal.ZERO);
            BigDecimal netProfit = income.subtract(expense);

            totalIncome = totalIncome.add(income);
            totalExpense = totalExpense.add(expense);
            cumulativeIncome = cumulativeIncome.add(income);
            cumulativeExpense = cumulativeExpense.add(expense);
            cumulativeNetProfit = cumulativeNetProfit.add(netProfit);

            FinancialDashboardMonthDto monthDto = new FinancialDashboardMonthDto();
            monthDto.setMonth(month.format(MONTH_FORMAT));
            monthDto.setIncome(income);
            monthDto.setExpense(expense);
            monthDto.setNetProfit(netProfit);
            monthDto.setCumulativeIncome(cumulativeIncome);
            monthDto.setCumulativeExpense(cumulativeExpense);
            monthDto.setCumulativeNetProfit(cumulativeNetProfit);
            monthlyData.add(monthDto);
        }

        BigDecimal assets = zeroIfNull(
                trialBalanceDataRepository.fetchTotalAssets(periodStart, periodEndExclusive)
        ).add(zeroIfNull(
                assetsRegistryRepository.fetchTotalAssets()
        ));
        BigDecimal liabilities = zeroIfNull(
                trialBalanceDataRepository.fetchTotalLiabilities(periodStart, periodEndExclusive)
        );

        BigDecimal netProfit = totalIncome.subtract(totalExpense);

        FinancialDashboardDto dto = new FinancialDashboardDto();
        dto.setTotalIncome(totalIncome);
        dto.setTotalExpense(totalExpense);
        dto.setNetProfit(netProfit);

        dto.setNetWorth(assets.subtract(liabilities));

        dto.setFiscalPeriodStart(periodStart);
        dto.setFiscalPeriodEnd(periodStart.plusYears(1).minusDays(1));
        dto.setAsOfDate(today);
        dto.setMonthlyData(monthlyData);
        return dto;
    }

    static LocalDate fiscalPeriodStart(LocalDate date) {
        int startYear = date.getMonthValue() < 4 ? date.getYear() - 1 : date.getYear();
        return LocalDate.of(startYear, 4, 1);
    }

    private BigDecimal zeroIfNull(BigDecimal amount) {
        return amount == null ? BigDecimal.ZERO : amount;
    }
}

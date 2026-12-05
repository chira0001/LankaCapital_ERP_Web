package com.lankacapital.server.dtos;

import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
public class FinancialDashboardDto {

    private BigDecimal totalIncome;
    private BigDecimal totalExpense;
    private BigDecimal netProfit;
    private BigDecimal netWorth;
    private LocalDate fiscalPeriodStart;
    private LocalDate fiscalPeriodEnd;
    private LocalDate asOfDate;
    private List<FinancialDashboardMonthDto> monthlyData;
}
package com.lankacapital.server.dtos;

import lombok.Data;

import java.math.BigDecimal;

@Data
public class FinancialDashboardMonthDto {
    private String month;
    private BigDecimal income;
    private BigDecimal expense;
    private BigDecimal netProfit;
    private BigDecimal cumulativeIncome;
    private BigDecimal cumulativeExpense;
    private BigDecimal cumulativeNetProfit;
}

package com.lankacapital.server.queryProjectors;

import java.math.BigDecimal;

public interface DashboardMonthlyLoanIncomeProjection {
    Integer getYear();
    Integer getMonth();
    BigDecimal getDocumentCharge();
    BigDecimal getInterestIncome();
}

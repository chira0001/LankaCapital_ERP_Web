package com.lankacapital.server.queryProjectors;

import java.math.BigDecimal;

public interface TotalIncomeProjection {
    BigDecimal getTotDocumentCharge();
    BigDecimal getTotInterest();
    BigDecimal getTotInterestIncome();
}

package com.lankacapital.server.queryProjectors;

import java.math.BigDecimal;

public interface DashboardMonthlyExpenseProjection {
    Integer getYear();
    Integer getMonth();
    BigDecimal getTotalExpense();
}

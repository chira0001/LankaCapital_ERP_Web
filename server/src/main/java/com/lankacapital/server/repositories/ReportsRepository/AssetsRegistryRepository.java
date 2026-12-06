package com.lankacapital.server.repositories.ReportsRepository;

import com.lankacapital.server.entities.reports.AssetsRegistry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;

@Repository
public interface AssetsRegistryRepository extends JpaRepository<AssetsRegistry, Long> {

    @Query("""
            SELECT
            COALESCE(SUM(amount), 0) as balance
            FROM AssetsRegistry
            """)
    BigDecimal fetchTotalAssets();
}

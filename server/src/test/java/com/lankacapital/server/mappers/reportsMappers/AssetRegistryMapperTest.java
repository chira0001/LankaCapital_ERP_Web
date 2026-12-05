package com.lankacapital.server.mappers.reportsMappers;

import com.lankacapital.server.dtos.AdminDto.ReportsDtos.AssetsDto;
import com.lankacapital.server.entities.reports.AssetsRegistry;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class AssetRegistryMapperTest {
    @Test
    void mapsAssetsWithNullableFieldsWithoutFailing() {
        AssetsRegistry asset = new AssetsRegistry();
        asset.setId(7L);
        asset.setAssetName("Office equipment");

        AssetsDto result = AssetRegistryMapper.mapToAssetsDto(asset);

        assertEquals(7L, result.getId());
        assertEquals("Office equipment", result.getAssetName());
        assertNull(result.getPurchasedMonth());
        assertNull(result.getDepreciationMonth());
        assertNull(result.getRate());
        assertNull(result.getAmount());
    }
}

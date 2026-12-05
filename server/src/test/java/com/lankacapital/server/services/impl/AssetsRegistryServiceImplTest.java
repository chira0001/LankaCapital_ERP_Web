package com.lankacapital.server.services.impl;

import com.lankacapital.server.dtos.AdminDto.ReportsDtos.AssetsDto;
import com.lankacapital.server.entities.reports.AssetsRegistry;
import com.lankacapital.server.repositories.ReportsRepository.AssetsRegistryRepository;
import com.lankacapital.server.repositories.ReportsRepository.FinancialNoteDataRepository;
import com.lankacapital.server.services.impl.ReportsServiceImpl.AssetsRegistryServiceImpl;
import com.lankacapital.server.exceptions.ResourceExistException;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AssetsRegistryServiceImplTest {
    @Test
    void updatesExistingAssetAndReturnsTheRegistryDto() {
        AssetsRegistryRepository repository = mock(AssetsRegistryRepository.class);
        FinancialNoteDataRepository financialNoteRepository =
                mock(FinancialNoteDataRepository.class);
        when(repository.existsById(9L)).thenReturn(true);
        when(repository.save(any(AssetsRegistry.class))).thenAnswer(invocation -> invocation.getArgument(0));
        AssetsRegistryServiceImpl service =
                new AssetsRegistryServiceImpl(repository, financialNoteRepository);

        AssetsDto update = new AssetsDto();
        update.setAssetName("Office equipment");
        update.setPurchasedMonth("2026-04-03");
        update.setDepreciationMonth("2027-03-12");
        update.setRate("5.0");
        update.setAmount(new BigDecimal("1250.00"));

        AssetsDto result = service.updateAsset(9L, update);

        assertEquals(9L, result.getId());
        assertEquals("Office equipment", result.getAssetName());
        assertEquals("2026-04-03", result.getPurchasedMonth());
        assertEquals("5.0", result.getRate());
        assertEquals(new BigDecimal("1250.00"), result.getAmount());
        verify(repository).save(any(AssetsRegistry.class));
    }

    @Test
    void refusesToDeleteAssetUsedByFinancialNotes() {
        AssetsRegistryRepository repository = mock(AssetsRegistryRepository.class);
        FinancialNoteDataRepository financialNoteRepository =
                mock(FinancialNoteDataRepository.class);
        when(repository.existsById(9L)).thenReturn(true);
        when(financialNoteRepository.existsByAssetsRegistry_Id(9L)).thenReturn(true);
        AssetsRegistryServiceImpl service =
                new AssetsRegistryServiceImpl(repository, financialNoteRepository);

        assertThrows(ResourceExistException.class, () -> service.deleteAsset(9L));

        verify(repository, never()).deleteById(9L);
    }

    @Test
    void deletesAssetNotUsedByFinancialNotes() {
        AssetsRegistryRepository repository = mock(AssetsRegistryRepository.class);
        FinancialNoteDataRepository financialNoteRepository =
                mock(FinancialNoteDataRepository.class);
        when(repository.existsById(9L)).thenReturn(true);
        when(financialNoteRepository.existsByAssetsRegistry_Id(9L)).thenReturn(false);
        AssetsRegistryServiceImpl service =
                new AssetsRegistryServiceImpl(repository, financialNoteRepository);

        service.deleteAsset(9L);

        verify(repository).deleteById(9L);
    }
}

package com.lankacapital.server.services.impl.ReportsServiceImpl;

import com.lankacapital.server.dtos.AdminDto.ReportsDtos.AssetsDto;
import com.lankacapital.server.dtos.AdminDto.ReportsDtos.TrialBalanceDataDto;
import com.lankacapital.server.entities.reports.AssetsRegistry;
import com.lankacapital.server.exceptions.ResourceExistException;
import com.lankacapital.server.exceptions.ResourceNotFoundException;
import com.lankacapital.server.mappers.reportsMappers.AssetRegistryMapper;
import com.lankacapital.server.repositories.ReportsRepository.AssetsRegistryRepository;
import com.lankacapital.server.repositories.ReportsRepository.FinancialNoteDataRepository;
import com.lankacapital.server.services.ReportsService.AssetsRegistryService;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@AllArgsConstructor
public class AssetsRegistryServiceImpl implements AssetsRegistryService {

    private AssetsRegistryRepository assetsRegistryRepository;
    private FinancialNoteDataRepository financialNoteDataRepository;

    @Override
    public AssetsRegistry addAssetToRegistry(AssetsDto assetsDto) {
        AssetsRegistry assetsRegistry = AssetRegistryMapper.mapToAssetsRegistry(assetsDto);
        return assetsRegistryRepository.save(assetsRegistry);
    }

    @Override
    public List<AssetsDto> getAllAssets() {
        List<AssetsRegistry> assetsRegistries = assetsRegistryRepository.findAll();
        return assetsRegistries.stream().map(AssetRegistryMapper::mapToAssetsDto).toList();
    }

    @Override
    public AssetsDto updateAsset(Long id, AssetsDto assetsDto) {
        if (!assetsRegistryRepository.existsById(id)) {
            throw new ResourceNotFoundException("Asset not found");
        }
        AssetsRegistry updatedAsset = AssetRegistryMapper.mapToAssetsRegistry(assetsDto);
        updatedAsset.setId(id);
        return AssetRegistryMapper.mapToAssetsDto(assetsRegistryRepository.save(updatedAsset));
    }

    @Override
    public void deleteAsset(Long id) {
        if (!assetsRegistryRepository.existsById(id)) {
            throw new ResourceNotFoundException("Asset not found");
        }
        if (financialNoteDataRepository.existsByAssetsRegistry_Id(id)) {
            throw new ResourceExistException(
                    "This asset is used by financial note records and cannot be deleted"
            );
        }
        assetsRegistryRepository.deleteById(id);
    }
}

package com.agentpayhub.repository;

import com.agentpayhub.model.SubscriptionRecord;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SubscriptionRecordRepository extends JpaRepository<SubscriptionRecord, Long> {
    List<SubscriptionRecord> findByProviderAddressIgnoreCase(String providerAddress);

    List<SubscriptionRecord> findByUserAddressIgnoreCase(String userAddress);
}

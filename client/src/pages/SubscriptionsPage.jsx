import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import SubscriptionsSection from '../components/SubscriptionsSection';
import InstaPayModal from '../components/InstaPayModal';
import OtherSectionsStrip from '../components/OtherSectionsStrip';
import FloatingVeggieCluster from '../components/FloatingVeggieCluster';

export default function SubscriptionsPage() {
  const { plans, loading } = useCatalog();
  const [selectedPlan, setSelectedPlan] = useState(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  return (
    <main className="relative min-h-screen bg-[#F7F8F5] overflow-x-clip">
      <FloatingVeggieCluster variant="salads" />
      {loading && plans.length === 0 ? (
        <div className="py-28 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#129442]" />
        </div>
      ) : (
        <SubscriptionsSection plans={plans} onSelectPlan={(plan) => setSelectedPlan(plan)} />
      )}

      <OtherSectionsStrip exclude={['subscriptions']} />
      <InstaPayModal plan={selectedPlan} onClose={() => setSelectedPlan(null)} />
    </main>
  );
}

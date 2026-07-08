import { useState, useCallback, useEffect } from "react";
import { Notification } from "@/components/NotificationsModal";

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [previousRanking, setPreviousRanking] = useState<any[]>([]);

  const addNotification = useCallback((notification: Omit<Notification, "id">) => {
    const id = `${Date.now()}-${Math.random()}`;
    const newNotification: Notification = {
      ...notification,
      id,
    };

    setNotifications((prev) => [newNotification, ...prev].slice(0, 10)); // Manter últimas 10

    // Auto-remover após 8 segundos
    const timer = setTimeout(() => {
      removeNotification(id);
    }, 8000);

    return () => clearTimeout(timer);
  }, []);

  const removeNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const checkRankingChanges = useCallback(
    (currentRanking: any[]) => {
      if (previousRanking.length === 0) {
        setPreviousRanking(currentRanking);
        return;
      }

      // Verificar mudanças de posição
      currentRanking.forEach((vendor) => {
        const prevVendor = previousRanking.find(
          (v) => v.accessId === vendor.accessId
        );

        if (prevVendor) {
          // Mudança de posição
          if (prevVendor.position !== vendor.position) {
            const positionChange = prevVendor.position - vendor.position;
            if (positionChange > 0) {
              addNotification({
                type: "position_changed",
                vendorName: vendor.vendorName,
                message: `${vendor.vendorName} subiu ${positionChange} posição(ões) no ranking!`,
                timestamp: new Date(),
                icon: "🎯",
                color: "yellow",
              });
            } else if (positionChange < 0) {
              addNotification({
                type: "position_changed",
                vendorName: vendor.vendorName,
                message: `${vendor.vendorName} desceu ${Math.abs(positionChange)} posição(ões) no ranking.`,
                timestamp: new Date(),
                icon: "📉",
                color: "orange",
              });
            }
          }

          // Alta taxa de conversão
          if (vendor.conversionRate >= 50 && prevVendor.conversionRate < 50) {
            addNotification({
              type: "high_conversion",
              vendorName: vendor.vendorName,
              message: `${vendor.vendorName} atingiu ${vendor.conversionRate}% de taxa de conversão!`,
              timestamp: new Date(),
              icon: "📈",
              color: "blue",
            });
          }

          // Muitas matrículas
          if (
            vendor.enrollment >= 5 &&
            prevVendor.enrollment < 5
          ) {
            addNotification({
              type: "goal_reached",
              vendorName: vendor.vendorName,
              message: `${vendor.vendorName} atingiu ${vendor.enrollment} matrículas!`,
              timestamp: new Date(),
              icon: "🎉",
              color: "green",
            });
          }
        }
      });

      setPreviousRanking(currentRanking);
    },
    [previousRanking, addNotification]
  );

  const checkOldLeads = useCallback(
    (leads: Record<number, any[]>) => {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const oldLeadsMap = new Map<number, any>();

      Object.entries(leads).forEach(([listId, listLeads]) => {
        listLeads.forEach(lead => {
          if (new Date(lead.updatedAt) < thirtyDaysAgo && !oldLeadsMap.has(lead.id)) {
            oldLeadsMap.set(lead.id, lead);
          }
        });
      });

      if (oldLeadsMap.size > 0) {
        const oldLeadsList = Array.from(oldLeadsMap.values());
        const message = oldLeadsList.length === 1 
          ? `${oldLeadsList[0].name} está sem movimento há mais de 30 dias`
          : `${oldLeadsList.length} leads estão sem movimento há mais de 30 dias`;
        
        addNotification({
          type: "warning",
          message,
          timestamp: new Date(),
          icon: "⚠️",
          color: "orange",
        });
      }
    },
    [addNotification]
  );

  return {
    notifications,
    addNotification,
    removeNotification,
    clearNotifications,
    checkRankingChanges,
    checkOldLeads,
  };
}

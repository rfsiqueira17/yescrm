import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Bell, Trophy, Target, TrendingUp, X } from "lucide-react";
import { useState, useEffect } from "react";

export interface Notification {
  id: string;
  type: "goal_reached" | "position_changed" | "high_conversion" | "warning";
  vendorName?: string;
  message: string;
  timestamp: Date;
  icon?: React.ReactNode;
  color: string;
}

interface NotificationsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  notifications: Notification[];
  onClear: () => void;
  onRemove: (id: string) => void;
}

export default function NotificationsModal({
  open,
  onOpenChange,
  notifications,
  onClear,
  onRemove,
}: NotificationsModalProps) {
  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "goal_reached":
        return <Target className="w-5 h-5 text-green-600" />;
      case "position_changed":
        return <Trophy className="w-5 h-5 text-yellow-600" />;
      case "high_conversion":
        return <TrendingUp className="w-5 h-5 text-blue-600" />;
      default:
        return <Bell className="w-5 h-5 text-gray-600" />;
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case "goal_reached":
        return "bg-green-50 border-green-200";
      case "position_changed":
        return "bg-yellow-50 border-yellow-200";
      case "high_conversion":
        return "bg-blue-50 border-blue-200";
      default:
        return "bg-gray-50 border-gray-200";
    }
  };

  const getNotificationBadgeColor = (type: string) => {
    switch (type) {
      case "goal_reached":
        return "bg-green-100 text-green-800";
      case "position_changed":
        return "bg-yellow-100 text-yellow-800";
      case "high_conversion":
        return "bg-blue-100 text-blue-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getNotificationLabel = (type: string) => {
    switch (type) {
      case "goal_reached":
        return "Meta Atingida";
      case "position_changed":
        return "Mudança de Posição";
      case "high_conversion":
        return "Alta Conversão";
      default:
        return "Notificação";
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-96">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-6 h-6 text-yellow-600" />
              <DialogTitle>Notificações</DialogTitle>
            </div>
            {notifications.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onClear}
                className="text-gray-600 hover:text-gray-900"
              >
                Limpar Tudo
              </Button>
            )}
          </div>
        </DialogHeader>

        <ScrollArea className="h-full max-h-80 pr-4">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Bell className="w-12 h-12 text-gray-300 mb-4" />
              <p className="text-gray-500">Nenhuma notificação no momento</p>
              <p className="text-sm text-gray-400 mt-1">
                Você receberá notificações quando vendedores atingirem metas ou mudarem de posição
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {notifications.map((notification) => (
                <Card
                  key={notification.id}
                  className={`border ${getNotificationColor(notification.type)}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 flex-1">
                        <div className="mt-1">
                          {getNotificationIcon(notification.type)}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-semibold text-gray-900">
                              {notification.vendorName}
                            </p>
                            <Badge className={getNotificationBadgeColor(notification.type)}>
                              {getNotificationLabel(notification.type)}
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-700 mb-2">
                            {notification.message}
                          </p>
                          <p className="text-xs text-gray-500">
                            {new Date(notification.timestamp).toLocaleString("pt-BR")}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => onRemove(notification.id)}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

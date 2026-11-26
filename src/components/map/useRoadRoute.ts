import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Coordinates } from "@/types/domain";
import { fetchRoadRoute } from "@/services/roadRoute";

type RouteEnds = { from: Coordinates; to: Coordinates };

/**
 * Pontos do trajecto para desenhar no mapa. Enquanto carrega, ou se a rota real
 * falhar, mostra o segmento recto entre os pontos (nunca uma curva inventada).
 */
export function useRoadRoute(route?: RouteEnds): Coordinates[] {
  const query = useQuery({
    queryKey: ["road-route", route?.from.latitude, route?.from.longitude, route?.to.latitude, route?.to.longitude],
    queryFn: ({ signal }) => fetchRoadRoute(route!.from, route!.to, signal),
    enabled: !!route,
    staleTime: Infinity,
    retry: 1,
  });
  return useMemo(() => {
    if (!route) return [];
    if (query.data) return query.data;
    if (query.isError) return [route.from, route.to];
    return [];
  }, [route, query.data, query.isError]);
}

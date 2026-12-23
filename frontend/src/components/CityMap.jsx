import React from 'react';
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  Tooltip,
} from 'react-leaflet';

function CityMap({ coordinates }) {
  if (!coordinates || coordinates.length === 0) return null;

  // Calculate center from all coordinates
  const avgLat =
    coordinates.reduce((sum, c) => sum + c.lat, 0) / coordinates.length;
  const avgLon =
    coordinates.reduce((sum, c) => sum + c.lon, 0) / coordinates.length;

  // Calculate max demand for scaling circle radius
  const maxDemand = Math.max(...coordinates.map((c) => c.demand));

  function getRadius(demand) {
    // Scale from 5 to 25 based on demand relative to max
    return 5 + (demand / maxDemand) * 20;
  }

  function getColor(satisfaction) {
    if (satisfaction >= 80) return '#10b981';
    if (satisfaction >= 50) return '#f59e0b';
    return '#ef4444';
  }

  return (
    <div className="card shadow-sm mb-4">
      <div className="card-header bg-white">
        <h5 className="card-title mb-0">
          <i className="fas fa-map-marked-alt me-2 text-primary"></i>
          City Electricity Allocation Map (TPFA)
        </h5>
      </div>
      <div className="card-body p-0">
        <MapContainer
          center={[avgLat, avgLon]}
          zoom={12}
          className="city-map"
          style={{ height: '400px', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {coordinates.map((item, idx) => {
            const color = getColor(item.satisfaction);
            return (
              <CircleMarker
                key={idx}
                center={[item.lat, item.lon]}
                radius={getRadius(item.demand)}
                pathOptions={{
                  color: color,
                  fillColor: color,
                  fillOpacity: 0.6,
                }}
              >
                <Popup>
                  <div>
                    <b>{item.area_name}</b> ({item.area_type})
                    <br />
                    Allocated: {item.allocation}/{item.demand} MW
                    <br />
                    Satisfaction: {item.satisfaction}%
                  </div>
                </Popup>
                <Tooltip>{item.area_name}</Tooltip>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
}

export default CityMap;

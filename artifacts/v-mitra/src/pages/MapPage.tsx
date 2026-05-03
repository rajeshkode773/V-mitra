import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, MapPin, Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";

// Fix leaflet icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Mock locations
const mockLocations = [
  { id: 1, name: "Govt Boys High School (Polling Station 45)", lat: 28.6139, lng: 77.2090, type: "booth" },
  { id: 2, name: "Community Center (Voter ID Camp)", lat: 28.6200, lng: 77.2100, type: "center" },
  { id: 3, name: "District Election Office", lat: 28.6100, lng: 77.2200, type: "office" },
];

function RecenterMap({ position }: { position: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(position, 14);
  }, [position, map]);
  return null;
}

export default function MapPage() {
  const [position, setPosition] = useState<[number, number]>([28.6139, 77.2090]); // Default Delhi
  const [search, setSearch] = useState("");

  const locateUser = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setPosition([pos.coords.latitude, pos.coords.longitude]);
        },
        () => alert("Please allow location access to find nearby booths.")
      );
    }
  };

  useEffect(() => {
    locateUser();
  }, []);

  return (
    <div className="flex flex-col h-full bg-background">
      <div className="p-4 bg-primary text-primary-foreground shrink-0 rounded-b-3xl mb-4 shadow-sm">
        <h2 className="text-xl font-bold mb-2 flex items-center gap-2">
          <MapPin className="w-6 h-6" />
          Find Booths & Offices
        </h2>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Search by area..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-background text-foreground border-none pl-9 h-10 rounded-xl"
            />
          </div>
          <Button size="icon" onClick={locateUser} variant="secondary" className="rounded-xl h-10 w-10">
            <Navigation className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="flex-1 rounded-3xl overflow-hidden border border-border shadow-sm mx-4 mb-4 relative z-0">
        <MapContainer center={position} zoom={13} style={{ height: "100%", width: "100%" }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <RecenterMap position={position} />
          
          <Marker position={position}>
            <Popup>You are here</Popup>
          </Marker>

          {mockLocations.map(loc => (
            <Marker key={loc.id} position={[loc.lat, loc.lng]}>
              <Popup>
                <div className="font-bold">{loc.name}</div>
                <div className="text-sm text-muted-foreground capitalize mt-1 border-t pt-1">
                  Type: {loc.type}
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}

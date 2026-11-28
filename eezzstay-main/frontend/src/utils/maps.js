export const getHostelDirectionsUrl = (hostel) => {
  if (!hostel) return null;

  const hasCoordinates =
    Number.isFinite(Number(hostel.latitude)) &&
    Number.isFinite(Number(hostel.longitude)) &&
    hostel.latitude !== null &&
    hostel.latitude !== undefined &&
    hostel.longitude !== null &&
    hostel.longitude !== undefined;
  const destination = hasCoordinates
    ? `${hostel.latitude},${hostel.longitude}`
    : [hostel.address, hostel.locality, hostel.city].filter(Boolean).join(', ');

  if (!destination) return null;

  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
};

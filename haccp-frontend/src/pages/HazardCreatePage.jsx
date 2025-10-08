import React from "react";
import { useNavigate } from "react-router-dom";
import AddHazard from "../components/AddHazard.jsx";

export default function HazardCreatePage() {
  const navigate = useNavigate();
  return (
    <>
      <h2 className="text-2xl font-bold mb-4">Add new hazard</h2>
      <AddHazard onCreated={() => navigate("/hazards")} />
    </>
  );
}

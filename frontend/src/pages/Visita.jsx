// Registro de Visita Técnica (30/11/2026). A tela é comum com a Reunião: components/RegistroSimples.jsx.
import React from 'react';
import RegistroSimples, { CONFIG_VISITA } from '../components/RegistroSimples';

export default function Visita() {
  return <RegistroSimples config={CONFIG_VISITA} />;
}

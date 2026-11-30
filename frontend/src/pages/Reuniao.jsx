// Registro de Reunião (30/11/2026). A tela é comum com a Visita Técnica: components/RegistroSimples.jsx.
import React from 'react';
import RegistroSimples, { CONFIG_REUNIAO } from '../components/RegistroSimples';

export default function Reuniao() {
  return <RegistroSimples config={CONFIG_REUNIAO} />;
}

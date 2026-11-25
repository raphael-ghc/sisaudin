// Imagens dos campos de texto (decisão de 19/11/2026): a imagem colada ou arrastada no editor é
// enviada ao servidor (uploads/imagens) e o texto guarda só o endereço, em vez do base64 que
// estourava o tamanho dos campos. Antes do envio, imagens largas são reduzidas no máximo 30%.
import api from '../api/axiosInstance';

const LARGURA_REFERENCIA = 1600; // px: acima disso a imagem é reduzida
const REDUCAO_MAXIMA = 0.3;       // nunca reduz mais que 30% (decisão da área)

const carregarImagem = (url) => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = reject;
  img.src = url;
});

/** Reduz a imagem (no máximo 30%) se ela for mais larga que 1600 px. GIF fica como está (animação). */
const reduzir = async (blob, dataUrl) => {
  if (blob.type === 'image/gif') return blob;
  const img = await carregarImagem(dataUrl);
  if (img.naturalWidth <= LARGURA_REFERENCIA) return blob;
  const fator = Math.max(1 - REDUCAO_MAXIMA, LARGURA_REFERENCIA / img.naturalWidth);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.naturalWidth * fator);
  canvas.height = Math.round(img.naturalHeight * fator);
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  const tipo = blob.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
  const reduzida = await new Promise((resolve) => canvas.toBlob(resolve, tipo, 0.92));
  return reduzida && reduzida.size < blob.size ? reduzida : blob;
};

/** Envia a imagem (data URL) e devolve o endereço gravado ("/uploads/imagens/..."). */
export const enviarImagemDataUrl = async (dataUrl) => {
  const original = await (await fetch(dataUrl)).blob();
  const arquivo = await reduzir(original, dataUrl);
  const ext = (arquivo.type.split('/')[1] || 'png').replace('jpeg', 'jpg');
  const formData = new FormData();
  formData.append('file', arquivo, `imagem.${ext}`);
  const { data } = await api.post('/imagens', formData);
  if (!data || !data.url) throw new Error('O servidor não devolveu o endereço da imagem.');
  return data.url;
};

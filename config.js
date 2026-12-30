window.SITE = {
  nome: "Datê Ateliê",

  whatsapp: {
    numero: "5585981656379", // TEMPORÁRIO (testes): trocar aqui pelo número definitivo, só dígitos com 55 + DDD
  },

  // Preço TOTAL de cada quantidade, em reais. O valor por peça e a economia são calculados sozinhos.
  // A última quantidade aparece como "100+" e o preço por peça dela vale daí em diante.
  precos: {
    10: 159.90, 20: 299.90, 30: 434.90, 40: 549.90, 50: 649.50,
    60: 734.90, 70: 804.90, 80: 859.90, 90: 899.90, 100: 924.90,
  },

  // Antecedência mínima entre o pedido e a data do evento (fabricação + envio)
  prazoMinimoDias: 20,

  // Modelos do formulário. O id é o mesmo do data-modelo em "Criações do ateliê" (index.html).
  // Se um modelo tiver tabela própria, acrescente nele: precos: { 10: ..., 20: ... }
  modelos: [
    { id: "casinha", nome: "Bolsa casinha" },
    { id: "lancheira", nome: "Lancheira retangular" },
    { id: "transversal", nome: "Bolsa transversal" },
  ],

  contato: {
    email: "dateatelieof@gmail.com",
    // Opcional: chave do Web3Forms (https://web3forms.com). Se vazio, usa FormSubmit.
    web3formsChave: "",
    assunto: "Novo pedido de orçamento pelo site Datê Ateliê",
    sucesso: "Pedido pronto no WhatsApp. Toque em enviar na conversa para concluir.",
    falha: "Não foi possível enviar por aqui. Escreva para dateatelieof@gmail.com.",
  },

  frames: {
    total: 240,
    desktop: "assets/frames/desktop/f_{n}.webp",
    mobile: "assets/frames/mobile/f_{n}.webp",
  },
};

// Ícones da Sublu: grade 24x24, traço 2, pontas retas, cantos levemente arredondados, diagonais de 60°.
// Cópia do acervo oficial (site Sublu, pasta marca/icones). Para mudar um ícone, mude lá e copie para cá.
// Cada valor é o desenho de dentro do <svg> (usa currentColor: segue a cor do texto nos dois temas).
export const ICONES = {
  "inicio": "<path d=\"M4 20.5 V10.3 L12 5.7 L20 10.3 V20.5 H14.2 V15 H9.8 V20.5 Z\"/>", // Início
  "buscar": "<circle cx=\"10.3\" cy=\"9.8\" r=\"6.3\"/><path d=\"M13.4 15.3 L16.9 21.3\"/>", // Buscar
  "juntos": "<circle cx=\"9\" cy=\"8\" r=\"3.3\"/><path d=\"M2.5 20.5 L4.9 16.3 H13.1 L15.5 20.5\"/><path d=\"M14.6 4.9 A3.3 3.3 0 0 1 14.6 11.1\"/><path d=\"M16.2 16.3 H17.6 L20.4 20.5\"/>", // Juntos
  "perfil": "<circle cx=\"12\" cy=\"7.5\" r=\"3.6\"/><path d=\"M4.5 20.5 L7.1 16 H16.9 L19.5 20.5\"/>", // Perfil
  "convidar": "<circle cx=\"9.5\" cy=\"7.5\" r=\"3.6\"/><path d=\"M2.5 20.5 L5.1 16 H13.9 L16.5 20.5\"/><path d=\"M19 7.5 V14.5 M15.5 11 H22.5\"/>", // Convidar
  "numeros": "<path d=\"M5 20.5 V13 M10 20.5 V4.5 M15 20.5 V9.5 M20 20.5 V15.5\"/>", // Números
  "voltar": "<path d=\"M15.5 4.6 L7.5 12 L15.5 19.4\"/>", // Voltar
  "avancar": "<path d=\"M8.5 4.6 L16.5 12 L8.5 19.4\"/>", // Abrir
  "fechar": "<path d=\"M5.5 5.5 L18.5 18.5 M18.5 5.5 L5.5 18.5\"/>", // Fechar
  "mais": "<path d=\"M12 4.5 V19.5 M4.5 12 H19.5\"/>", // Adicionar
  "opcoes": "<path d=\"M12.0 3.1 L13.6 4.0 L13.6 6.0 L12.0 6.9 L10.4 6.0 L10.4 4.0Z\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M12.0 10.1 L13.6 11.1 L13.6 12.9 L12.0 13.9 L10.4 12.9 L10.4 11.1Z\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M12.0 17.1 L13.6 18.1 L13.6 19.9 L12.0 20.9 L10.4 19.9 L10.4 18.1Z\" fill=\"currentColor\" stroke=\"none\"/>", // Mais opções
  "confirmar": "<path d=\"M4.4 13.6 L10 16.9 L16.8 5.1\"/>", // Confirmar
  "seta": "<path d=\"M3.5 12 H16\"/><path d=\"M21.0 12.0 L14.8 15.6 L14.8 8.4Z\" fill=\"currentColor\" stroke=\"none\"/>", // Seta
  "seta-cima": "<path d=\"M12 20.5 V8\"/><path d=\"M12.0 3.0 L15.6 9.2 L8.4 9.2Z\" fill=\"currentColor\" stroke=\"none\"/>", // Para cima
  "seta-baixo": "<path d=\"M12 3.5 V16\"/><path d=\"M12.0 21.0 L8.4 14.8 L15.6 14.8Z\" fill=\"currentColor\" stroke=\"none\"/>", // Para baixo
  "coracao": "<path d=\"M12 20 L4.3 12.3 A4.4 4.4 0 0 1 12 7 A4.4 4.4 0 0 1 19.7 12.3 Z\"/>", // Favorito
  "coracao-cheio": "<path d=\"M12 20 L4.3 12.3 A4.4 4.4 0 0 1 12 7 A4.4 4.4 0 0 1 19.7 12.3 Z\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M12 20 L4.3 12.3 A4.4 4.4 0 0 1 12 7 A4.4 4.4 0 0 1 19.7 12.3 Z\"/>", // Favorito marcado
  "estrela": "<path d=\"M12.0 3.2 L14.3 9.4 L20.9 9.7 L15.7 13.8 L17.5 20.2 L12.0 16.5 L6.5 20.2 L8.3 13.8 L3.1 9.7 L9.7 9.4Z\"/>", // Nota
  "estrela-cheia": "<path d=\"M12.0 3.2 L14.3 9.4 L20.9 9.7 L15.7 13.8 L17.5 20.2 L12.0 16.5 L6.5 20.2 L8.3 13.8 L3.1 9.7 L9.7 9.4Z\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M12.0 3.2 L14.3 9.4 L20.9 9.7 L15.7 13.8 L17.5 20.2 L12.0 16.5 L6.5 20.2 L8.3 13.8 L3.1 9.7 L9.7 9.4Z\"/>", // Nota marcada
  "faisca": "<path d=\"M12 2.5 C12.6 8.6 15.4 11.4 21.5 12 C15.4 12.6 12.6 15.4 12 21.5 C11.4 15.4 8.6 12.6 2.5 12 C8.6 11.4 11.4 8.6 12 2.5 Z\" fill=\"currentColor\" stroke=\"none\"/>", // Faísca
  "sino": "<path d=\"M5.5 17 V11 A6.5 6.5 0 0 1 18.5 11 V17 L20 18.5 H4 Z\"/><path d=\"M9.5 21 H14.5\"/>", // Avisos
  "sino-desligado": "<path d=\"M5.5 17 V11 A6.5 6.5 0 0 1 18.5 11 V17 L20 18.5 H4 Z\"/><path d=\"M9.5 21 H14.5\"/><path d=\"M5.1 3.3 L18.9 20.7\"/>", // Sem avisos
  "compartilhar": "<path d=\"M20 9.5 H11 A6 6 0 0 0 5 15.5 V20\"/><path d=\"M21.5 9.5 L15.0 13.3 L15.0 5.7Z\" fill=\"currentColor\" stroke=\"none\"/>", // Compartilhar
  "editar": "<g transform=\"rotate(30 12 12)\"><path d=\"M10 3 H14 V16.5 L12 20.5 L10 16.5 Z\"/><path d=\"M10 6.5 H14\"/></g>", // Editar
  "apagar": "<path d=\"M3.5 6.5 H20.5 M9.5 6.5 V3.5 H14.5 V6.5\"/><path d=\"M5.8 6.5 L7 20.5 H17 L18.2 6.5\"/><path d=\"M10.3 10.5 V16.5 M13.7 10.5 V16.5\"/>", // Apagar
  "sair": "<path d=\"M12 3.5 H5 V20.5 H12\"/><path d=\"M9.5 12 H17\"/><path d=\"M22.0 12.0 L16.0 15.5 L16.0 8.5Z\" fill=\"currentColor\" stroke=\"none\"/>", // Sair
  "sincronizar": "<path d=\"M19 12 A7 7 0 0 1 7.2 17.1\"/><path d=\"M5 12 A7 7 0 0 1 16.8 6.9\"/><path d=\"M19.8 4.2 L15.6 9.2 L13.4 3.1Z\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M4.2 19.8 L8.4 14.8 L10.6 20.9Z\" fill=\"currentColor\" stroke=\"none\"/>", // Sincronizar
  "baixar": "<path d=\"M12 3 V12\"/><path d=\"M12.0 16.8 L8.5 10.8 L15.5 10.8Z\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M4 15 V20.5 H20 V15\"/>", // Baixar
  "importar": "<path d=\"M14 3.5 H19.5 V20.5 H4.5 V3.5 H10\"/><path d=\"M12 2.5 V10\"/><path d=\"M12.0 15.5 L8.5 9.5 L15.5 9.5Z\" fill=\"currentColor\" stroke=\"none\"/>", // Importar
  "instalar": "<path d=\"M7 2.5 H17 V21.5 H7 Z\"/><path d=\"M10.5 18.5 H13.5\"/><path d=\"M12 5.5 V9.5\"/><path d=\"M12.0 14.5 L9.0 9.3 L15.0 9.3Z\" fill=\"currentColor\" stroke=\"none\"/>", // Instalar
  "personalizar": "<path d=\"M3.5 6 H20.5 M3.5 12 H20.5 M3.5 18 H20.5\"/><path d=\"M14 3.5 H17 V8.5 H14 Z\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M6.5 9.5 H9.5 V14.5 H6.5 Z\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M12 15.5 H15 V20.5 H12 Z\" fill=\"currentColor\" stroke=\"none\"/>", // Personalizar
  "ordenar": "<path d=\"M3.5 6 H14.5 M3.5 12 H11.5 M3.5 18 H8.5\"/><path d=\"M18.5 4 V15\"/><path d=\"M18.5 20.5 L15.3 14.9 L21.7 14.9Z\" fill=\"currentColor\" stroke=\"none\"/>", // Ordenar
  "filtrar": "<path d=\"M3.0 4.5 L21.0 4.5 L14.0 12.3 L14.0 20.5 L10.0 18.0 L10.0 12.3Z\"/>", // Filtrar
  "sobre": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 10.5 V17\"/><path d=\"M10.8 6.4 H13.2 V8.8 H10.8 Z\" fill=\"currentColor\" stroke=\"none\"/>", // Sobre
  "cadeado": "<path d=\"M4.5 10.5 H19.5 V20.5 H4.5 Z\"/><path d=\"M8 10.5 V7.5 A4 4 0 0 1 16 7.5 V10.5\"/><path d=\"M12 13.5 V17.5\"/>", // Privacidade
  "documento": "<path d=\"M5.5 3.5 H14 L18.5 8 V20.5 H5.5 Z\"/><path d=\"M14 3.5 V8 H18.5\"/><path d=\"M8.5 12.5 H15.5 M8.5 16.5 H13\"/>", // Documento
  "chave": "<circle cx=\"7.5\" cy=\"16.5\" r=\"4\"/><g transform=\"rotate(-30 7.5 16.5)\"><path d=\"M11.5 16.5 H21 M17.5 16.5 V20 M20.5 16.5 V19\"/></g>", // Senha
  "email": "<path d=\"M3 5.5 H21 V18.5 H3 Z\"/><path d=\"M3 5.5 L12 10.7 L21 5.5\"/>", // E-mail
  "conversa": "<path d=\"M3.5 4.5 H20.5 V15.5 H11 L6.5 19.6 V15.5 H3.5 Z\"/><path d=\"M7.5 8.5 H16.5 M7.5 11.5 H13.5\"/>", // Fale conosco
  "ideia": "<path d=\"M9 15.7 A6.3 6.3 0 1 1 15 15.7 V17.5 H9 Z\"/><path d=\"M10 20.8 H14\"/>", // Ideias
  "problema": "<path d=\"M8 9.5 H16 V15 A4 4 0 0 1 8 15 Z\"/><path d=\"M9.5 9.5 A2.5 2.5 0 0 1 14.5 9.5\"/><path d=\"M12 11 V18.5\"/><path d=\"M8 11.5 L4.5 9.5 M8 14.5 H4 M8.6 17.5 L5 19.6 M16 11.5 L19.5 9.5 M16 14.5 H20 M15.4 17.5 L19 19.6\"/>", // Problema
  "tutorial": "<path d=\"M12 3.7 L22 9.5 L12 15.3 L2 9.5 Z\"/><path d=\"M6.5 12.1 V17.3 L12 20.3 L17.5 17.3 V12.1\"/><path d=\"M21 10 V16\"/>", // Tutorial
  "olho": "<path d=\"M2.5 12 Q12 2.6 21.5 12 Q12 21.4 2.5 12 Z\"/><circle cx=\"12\" cy=\"12\" r=\"2.7\" fill=\"currentColor\" stroke=\"none\"/>", // Ver
  "olho-fechado": "<path d=\"M2.5 10 Q12 19.4 21.5 10\"/><path d=\"M12 14.7 V18.5 M7.2 13.6 L5.3 16.9 M16.8 13.6 L18.7 16.9\"/>", // Sem spoiler
  "nao-curto": "<circle cx=\"12\" cy=\"12\" r=\"8.8\"/><path d=\"M7.6 4.4 L16.4 19.6\"/>", // Não curto
  "apoiar": "<path d=\"M12 11.5 L8.6 8.1 A2.1 2.1 0 0 1 12 5.4 A2.1 2.1 0 0 1 15.4 8.1 Z\"/><path d=\"M2.5 14.5 H6.5 L9 16.2 H13.5 A1.5 1.5 0 0 1 13.5 19.2 H9.5\"/><path d=\"M13.5 18.5 L18.4 15.7 A1.6 1.6 0 0 1 20 18.5 L14.5 21.5 H7 L2.5 19\"/>", // Apoiar
  "relogio": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7 V12 L15.9 14.25\"/>", // Horário
  "calendario": "<path d=\"M3.5 5.5 H20.5 V20.5 H3.5 Z M3.5 10 H20.5\"/><path d=\"M8 3 V7.5 M16 3 V7.5\"/><path d=\"M14.5 13.5 H17.5 V16.5 H14.5 Z\" fill=\"currentColor\" stroke=\"none\"/>", // Calendário
  "calendario-mais": "<path d=\"M3.5 5.5 H20.5 V20.5 H3.5 Z M3.5 10 H20.5\"/><path d=\"M8 3 V7.5 M16 3 V7.5\"/><path d=\"M12 12.5 V18.5 M9 15.5 H15\"/>", // Pôr na agenda
  "limpar": "<g transform=\"rotate(30 12 12)\"><path d=\"M12 2 V10.5\"/><path d=\"M8.3 10.5 H15.7 L17.2 20.5 H6.8 Z\"/><path d=\"M10.4 14 V20.5 M13.6 14 V20.5\"/></g>", // Zerar
  "alerta": "<path d=\"M12 3.5 L21.8 20.5 H2.2 Z\"/><path d=\"M12 9.5 V14.5\"/><path d=\"M10.9 16.3 H13.1 V18.5 H10.9 Z\" fill=\"currentColor\" stroke=\"none\"/>", // Atenção
  "ampulheta": "<path d=\"M6.5 3.5 H17.5 M6.5 20.5 H17.5\"/><path d=\"M7.5 3.5 L12 12 L16.5 3.5 M7.5 20.5 L12 12 L16.5 20.5\"/><path d=\"M9.7 20.5 L12 16.4 L14.3 20.5 Z\" fill=\"currentColor\" stroke=\"none\"/>", // Em breve
  "local": "<path d=\"M12 21.5 L6.4 13.6 A6.6 6.6 0 1 1 17.6 13.6 Z\"/><circle cx=\"12\" cy=\"9.6\" r=\"2.4\"/>", // Cidade
  "microfone": "<path d=\"M9 6.5 A3 3 0 0 1 15 6.5 V11.5 A3 3 0 0 1 9 11.5 Z\"/><path d=\"M5.5 11 A6.5 6.5 0 0 0 18.5 11\"/><path d=\"M12 17.5 V21 M8.5 21 H15.5\"/>", // Dublagem
  "presente": "<path d=\"M4.5 11 V20.5 H19.5 V11\"/><path d=\"M3 7.5 H21 V11 H3 Z\"/><path d=\"M12 7.5 V20.5\"/><path d=\"M12 7.5 L7.4 4.85 V7.5 M12 7.5 L16.6 4.85 V7.5\"/>", // Presente
  "megafone": "<path d=\"M3.5 9.5 V14.5 H7 L14 19 V5 L7 9.5 Z\"/><path d=\"M17.5 9.5 V14.5 M20.5 7.5 V16.5\"/>", // Divulgar
  "bolha": "<circle cx=\"9.5\" cy=\"14\" r=\"6\"/><circle cx=\"17.5\" cy=\"6.5\" r=\"3.3\"/><circle cx=\"19.5\" cy=\"15.5\" r=\"1.8\"/>", // Bolha
  "match": "<g transform=\"rotate(-12 9 13)\"><path d=\"M4 6.5 H13.5 V20.5 H4 Z\"/></g><g transform=\"rotate(12 15 13)\"><path d=\"M10.5 4 H20 V18 H10.5 Z\"/></g><g transform=\"rotate(12 15 11)\"><path d=\"M15.25 14.3 L12.6 11.6 A1.7 1.7 0 0 1 15.25 9.5 A1.7 1.7 0 0 1 17.9 11.6 Z\" fill=\"currentColor\" stroke=\"none\"/></g>", // Escolher juntos
  "listas": "<path d=\"M3.5 5.5 H6.5 V8.5 H3.5 Z M3.5 10.5 H6.5 V13.5 H3.5 Z M3.5 15.5 H6.5 V18.5 H3.5 Z\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M9.5 7 H20.5 M9.5 12 H18 M9.5 17 H20.5\"/>", // Listas
  "copiar": "<path d=\"M8.5 8.5 H20.5 V20.5 H8.5 Z\"/><path d=\"M15.5 5.5 V3.5 H3.5 V15.5 H5.5\"/>", // Copiar
  "link": "<g transform=\"rotate(-30 12 12)\"><path d=\"M10.5 8.5 H7 A3.5 3.5 0 0 0 7 15.5 H10.5 M13.5 8.5 H17 A3.5 3.5 0 0 1 17 15.5 H13.5 M8.5 12 H15.5\"/></g>", // Link
  "sem-internet": "<path d=\"M7 18.5 A4.5 4.5 0 0 1 6.6 9.5 A5.8 5.8 0 0 1 17.4 9.5 A4.5 4.5 0 0 1 17 18.5 Z\"/><path d=\"M5.1 3.3 L18.9 20.7\"/>", // Sem internet
  "rosto-feliz": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M8.3 8.5 H10.3 V11 H8.3 Z M13.7 8.5 H15.7 V11 H13.7 Z\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M7.8 14.2 A4.6 4.6 0 0 0 16.2 14.2\"/>", // Gostei
  "rosto-neutro": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M8.3 8.5 H10.3 V11 H8.3 Z M13.7 8.5 H15.7 V11 H13.7 Z\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M8.5 15.5 H15.5\"/>", // Mais ou menos
  "rosto-triste": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M8.3 8.5 H10.3 V11 H8.3 Z M13.7 8.5 H15.7 V11 H13.7 Z\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M7.8 17.3 A4.6 4.6 0 0 1 16.2 17.3\"/>", // Não gostei
  "sol-nascendo": "<path d=\"M2.5 18.5 H21.5\"/><path d=\"M7 18.5 A5 5 0 0 1 17 18.5\"/><path d=\"M12 4.5 V9 M4.3 9.6 L6.9 11.1 M19.7 9.6 L17.1 11.1\"/>", // Manhã
  "sol": "<circle cx=\"12\" cy=\"12\" r=\"4.3\"/><path d=\"M12 2.5 V5 M12 19 V21.5 M2.5 12 H5 M19 12 H21.5 M5.3 5.3 L7 7 M17 17 L18.7 18.7 M18.7 5.3 L17 7 M7 17 L5.3 18.7\"/>", // Dia
  "lua": "<path d=\"M19.8 14.6 A8.3 8.3 0 1 1 9.4 4.2 A6.6 6.6 0 0 0 19.8 14.6 Z\"/>", // Noite
  "tema": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 3 A9 9 0 0 1 12 21 Z\" fill=\"currentColor\" stroke=\"none\"/>", // Tema
  "celular": "<path d=\"M7 2.5 H17 V21.5 H7 Z\"/><path d=\"M10.5 18.5 H13.5\"/>", // Igual ao celular
  "minha-lista": "<path d=\"M8 5 H16 M4 9.5 H20 M7 14 H17 M5 18.5 H15\"/>", // Minha lista
  "filme": "<path d=\"M3.5 10 H20.5 V20.5 H3.5 Z\"/><path d=\"M3.5 5.5 H20.5 V10 H3.5 Z\"/><path d=\"M9 5.5 L6.4 10 M14.5 5.5 L11.9 10 M20 5.5 L17.4 10\"/>", // Filme / cinema
  "serie": "<path d=\"M3 7 H21 V19 H3 Z\"/><path d=\"M9.7 2.6 L12 6.6 L14.3 2.6\"/><path d=\"M8 21.5 H16\"/>", // Episódio novo
  "temporada": "<path d=\"M3 21 L7.6 8.4 L15.6 16.4 Z\"/><path d=\"M13 3 V6 M17.6 4.6 L15.4 6.8 M21 11 H18 M19.4 15.6 L17.2 13.4\"/><path d=\"M18.6 7.9 H21 V10.3 H18.6 Z M9.8 3.4 H12.2 V5.8 H9.8 Z\" fill=\"currentColor\" stroke=\"none\"/>", // Temporada nova
  "fim": "<path d=\"M5 21.5 V3.5\"/><path d=\"M5 4.5 H18.5 L15.9 9 L18.5 13.5 H5\"/>", // Série terminou
  "cancelada": "<path d=\"M3 7 H21 V19 H3 Z\"/><path d=\"M9.7 2.6 L12 6.6 L14.3 2.6\"/><path d=\"M9.7 9.6 L14.3 16.4 M14.3 9.6 L9.7 16.4\"/>", // Série cancelada
  "pipoca": "<path d=\"M5.5 10.5 H18.5 L16.8 20.5 H7.2 Z\"/><path d=\"M10.2 10.5 L10.7 20.5 M13.8 10.5 L13.3 20.5\"/><path d=\"M5.5 10.5 A2.6 2.6 0 0 1 8.6 6.8 A3.4 3.4 0 0 1 15.4 6.8 A2.6 2.6 0 0 1 18.5 10.5\"/>", // Estreia
  "ingresso": "<path d=\"M3 6.5 H21 V10 A2 2 0 0 0 21 14 V17.5 H3 V14 A2 2 0 0 0 3 10 Z\"/><path d=\"M15 8 V9.6 M15 11.2 V12.8 M15 14.4 V16\"/>", // Ingresso / evento
  "play": "<path d=\"M7 4.2 L20.5 12 L7 19.8 Z\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M7 4.2 L20.5 12 L7 19.8 Z\"/>", // Trailer
  "cena": "<path d=\"M4 5 H14 M6 9 H12\"/><path d=\"M17 9.5 C17.35 12.8 18.7 14.15 22 14.5 C18.7 14.85 17.35 16.2 17 19.5 C16.65 16.2 15.3 14.85 12 14.5 C15.3 14.15 16.65 12.8 17 9.5 Z\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M4 13 H9 M5.5 17 H8\"/>", // Cena pós-créditos
  "camera": "<path d=\"M3 7.5 H15 V16.5 H3 Z\"/><path d=\"M15 10.5 L21 7 V17 L15 13.5\"/>", // Documentário
  "tv-ao-vivo": "<path d=\"M3 7 H21 V19 H3 Z\"/><path d=\"M9.7 2.6 L12 6.6 L14.3 2.6\"/><circle cx=\"12\" cy=\"13\" r=\"2.6\" fill=\"currentColor\" stroke=\"none\"/>", // Reality
  "acao": "<path d=\"M12.0 3.0 L13.9 7.9 L17.3 7.2 L16.6 10.6 L21.5 12.5 L16.6 14.4 L17.3 17.8 L13.9 17.1 L12.0 22.0 L10.1 17.1 L6.7 17.8 L7.4 14.4 L2.5 12.5 L7.4 10.6 L6.7 7.2 L10.1 7.9Z\"/>", // Ação
  "comedia": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M7.5 10 L9.2 7.6 L10.9 10 M13.1 10 L14.8 7.6 L16.5 10\"/><path d=\"M7.2 13 H16.8 A4.8 4.8 0 0 1 7.2 13 Z\" fill=\"currentColor\" stroke=\"none\"/>", // Comédia
  "terror": "<path d=\"M5 21 V11 A7 7 0 0 1 19 11 V21 L16.7 19 L14.3 21 L12 19 L9.7 21 L7.3 19 Z\"/><path d=\"M8.6 9.8 H10.8 V13.2 H8.6 Z M13.2 9.8 H15.4 V13.2 H13.2 Z\" fill=\"currentColor\" stroke=\"none\"/>", // Terror
  "suspense": "<g transform=\"rotate(30 12 12)\"><path d=\"M10 13 H14 V21 H10 Z\"/><path d=\"M9 13 H15\"/><path d=\"M10.5 13 V5.5 L12 2.5 L13.5 5.5 V13\"/></g>", // Suspense
  "drama": "<path d=\"M5 3.5 H19 V11.5 A7 7 0 0 1 5 11.5 Z\"/><path d=\"M7.5 8.3 L10.3 9.3 M16.5 8.3 L13.7 9.3\"/><path d=\"M8.8 16.2 A4 4 0 0 1 15.2 16.2\"/>", // Drama
  "ficcao": "<g transform=\"rotate(30 12 12)\"><path d=\"M12 2 C15 4.5 16 8 16 12 V16.5 H8 V12 C8 8 9 4.5 12 2 Z\"/><circle cx=\"12\" cy=\"9\" r=\"1.7\"/><path d=\"M8 13 L5 16 V19 H8 M16 13 L19 16 V19 H16\"/><path d=\"M10.5 19 V22 M13.5 19 V22\"/></g>", // Ficção científica
  "fantasia": "<path d=\"M4 20.5 V9 H7 V11 H9.5 V9 H14.5 V11 H17 V9 H20 V20.5 Z\"/><path d=\"M10 20.5 V16.5 A2 2 0 0 1 14 16.5 V20.5\"/><path d=\"M12 9 V3 L15.5 4.5 L12 6\"/>", // Fantasia
  "romance": "<path d=\"M10.5 18.5 L4.2 12.2 A3.6 3.6 0 0 1 10.5 7.9 A3.6 3.6 0 0 1 16.8 12.2 Z\"/><path d=\"M2.5 21.5 L18.2 6.8\"/><path d=\"M21.6 3.6 L19.8 9.3 L15.7 5.0Z\" fill=\"currentColor\" stroke=\"none\"/>", // Romance
  "crime": "<path d=\"M2.5 16 H21.5\"/><path d=\"M6.5 16 L7.6 7.8 Q12 6.2 16.4 7.8 L17.5 16\"/><path d=\"M7.1 11.5 H16.9 L17.2 13.8 H6.8 Z\" fill=\"currentColor\" stroke=\"none\"/>", // Crime
  "misterio": "<path d=\"M8 8.5 A4 4 0 1 1 13.9 12 C12.6 12.7 12 13.6 12 15 V16\"/><path d=\"M10.8 18.6 H13.2 V21 H10.8 Z\" fill=\"currentColor\" stroke=\"none\"/>", // Mistério
  "anime": "<path d=\"M12.6 12.0 L12.7 12.2 L12.7 12.4 L12.7 12.7 L12.6 12.9 L12.3 13.2 L12.0 13.4 L11.6 13.4 L11.2 13.4 L10.8 13.3 L10.4 13.0 L10.1 12.6 L9.9 12.1 L9.8 11.5 L9.9 10.9 L10.2 10.3 L10.6 9.8 L11.2 9.4 L11.9 9.1 L12.6 9.1 L13.4 9.2 L14.2 9.6 L14.8 10.2 L15.3 10.9 L15.6 11.8 L15.7 12.7 L15.5 13.7 L15.0 14.6 L14.3 15.4 L13.4 16.0 L12.3 16.4 L11.2 16.4 L10.0 16.2 L8.9 15.6 L8.0 14.8 L7.3 13.7 L6.9 12.5 L6.8 11.1 L7.1 9.8 L7.8 8.5 L8.7 7.4 L10.0 6.6 L11.4 6.2 L12.9 6.1 L14.5 6.4 L15.9 7.1 L17.1 8.2 L18.0 9.6 L18.6 11.2 L18.7 12.9 L18.3 14.7 L17.5 16.3 L16.3 17.7 L14.8 18.7 L13.0 19.3 L11.1 19.5 L9.1 19.1 L7.3 18.2 L5.8 16.9 L4.6 15.2 L4.0 13.2 L3.8 11.1 L4.2 9.0 L5.1 7.0\"/>", // Anime
  "animacao": "<path d=\"M12 3.2 A8.8 8.8 0 1 0 12 20.8 C13.5 20.8 14.1 19.7 13.5 18.5 C12.8 17 13.9 15.5 15.5 15.5 H17.8 A3 3 0 0 0 20.8 12.5 C20.8 7.3 16.9 3.2 12 3.2 Z\"/><circle cx=\"7.6\" cy=\"12\" r=\"1.4\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"9.5\" cy=\"7.6\" r=\"1.4\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"14.3\" cy=\"7.4\" r=\"1.4\" fill=\"currentColor\" stroke=\"none\"/>", // Animação
  "familia": "<circle cx=\"7.5\" cy=\"6.5\" r=\"2.8\"/><path d=\"M2 19.5 L4.1 15.5 H10.9 L13 19.5\"/><circle cx=\"16.5\" cy=\"6.5\" r=\"2.8\"/><path d=\"M11.6 12 H18.6 L20.9 16\"/><circle cx=\"16.5\" cy=\"15.2\" r=\"1.9\"/><path d=\"M13 21.5 L14.3 19.2 H18.7 L20 21.5\"/>", // Família
  "guerra": "<path d=\"M4.5 15 A7.5 7.5 0 0 1 19.5 15\"/><path d=\"M2.5 15 H21.5 V17.5 H2.5 Z\"/><path d=\"M8 11 H16\"/>", // Guerra
  "historia": "<path d=\"M3 9 L12 3.8 L21 9 Z\"/><path d=\"M6 11.5 V18 M10 11.5 V18 M14 11.5 V18 M18 11.5 V18\"/><path d=\"M2.5 20.5 H21.5\"/>", // História
  "faroeste": "<path d=\"M2.5 13.5 C5 17.5 19 17.5 21.5 13.5\"/><path d=\"M6.5 14.8 V9.5 C6.5 7.3 8.2 6 10 6 L12 7.6 L14 6 C15.8 6 17.5 7.3 17.5 9.5 V14.8\"/>", // Faroeste
  "musica": "<path d=\"M9 18 V5.5 L20 3.5 V15.5\"/><circle cx=\"6.5\" cy=\"18\" r=\"2.5\"/><circle cx=\"17.5\" cy=\"15.5\" r=\"2.5\"/><path d=\"M9 9.5 L20 7.5\"/>", // Música
  "infantil": "<circle cx=\"12\" cy=\"13.5\" r=\"6.5\"/><circle cx=\"6.5\" cy=\"7.2\" r=\"2.4\"/><circle cx=\"17.5\" cy=\"7.2\" r=\"2.4\"/><path d=\"M9.2 11.2 H10.8 V12.8 H9.2 Z M13.2 11.2 H14.8 V12.8 H13.2 Z\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M10.3 16.2 H13.7\"/>", // Infantil
}

// Política de privacidade e Termos de uso (abertos também sem login)
import { CONTACT_EMAIL } from '../config'
import { Icon, BACK } from '../components/ui'

const UPDATED = '27 de dezembro de 2026 (perfil com foto ou avatar, frase e assistindo agora)'
const contact = CONTACT_EMAIL
  ? <>pelo e-mail <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></>
  : <>pelo próprio app (Perfil → Sobre)</>

function Privacy() {
  return <>
    <h1>Política de privacidade</h1>
    <p className="muted sm">Atualizada em {UPDATED}</p>
    <p>O Pós-Crédito é um app independente da Sublu para registrar filmes, séries e animes que você assiste. Esta política explica, em linguagem simples, quais dados usamos, para quê e como você controla tudo. Ela segue a Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018).</p>

    <h2>1. O que coletamos</h2>
    <ul>
      <li><b>Conta:</b> seu e-mail e senha (a senha é guardada de forma criptografada; nem nós conseguimos vê-la). Se você entrar com o Google, recebemos seu e-mail e seu nome, que usamos só para sugerir um apelido.</li>
      <li><b>Apelido:</b> o nome que aparece para quem assiste junto com você.</li>
      <li><b>Perfil (opcional):</b> uma foto sua ou um avatar pronto, uma frase sobre você e o que você está assistindo agora, se você escolher mostrar. A foto é reduzida no seu aparelho antes de ser enviada e fica guardada no Supabase. Você troca ou tira quando quiser, e tudo é apagado se você excluir a conta.</li>
      <li><b>O que você registra:</b> títulos, episódios vistos e datas, notas, “vi de novo”, listas, atores e dubladores favoritos.</li>
      <li><b>Preferências:</b> cidade escolhida para os cinemas, organização do Início e proteção contra spoiler.</li>
      <li><b>Recursos sociais:</b> grupos de “Assistir junto”, sua bolha e indicações que você envia ou recebe.</li>
      <li><b>Notificações:</b> se você ativar, guardamos o endereço técnico que o navegador cria para enviar avisos ao seu aparelho.</li>
      <li><b>Uso do app:</b> um único registro por dia em que você abre o app, dizendo só que houve uso, se o app está instalado e o tipo de aparelho (Android, iPhone ou computador). Não registramos o que você vê nem por quanto tempo.</li>
      <li><b>Visitas à tela de entrada:</b> contamos quantas vezes por dia a tela de entrar ou criar conta é aberta. É só um número por dia: não guardamos quem abriu, endereço IP nem nenhum identificador.</li>
      <li><b>Uso sem conta:</b> contamos quantas vezes por dia o app é aberto sem conta e quantas vezes aparece o pedido para criar conta (por motivo, como “Quero assistir”). São só números por dia, sem identificar ninguém. O que você marca sem conta (títulos, episódios, favoritos, listas, Não curto e avisos de cena pós-créditos) fica guardado só no seu aparelho e não é enviado para nós. Se você criar a conta ou entrar nela neste aparelho, tudo isso vai para a sua conta e a cópia do aparelho é apagada. Se limpar o navegador, trocar de aparelho ou, no iPhone, ficar uns 7 dias sem abrir pelo navegador, o que estava só no aparelho pode se perder. Também contamos, só como número do dia, a primeira vez que alguém marca algo sem conta em cada aparelho e quantas vezes quem está sem conta toca nos botões de criar conta, de entrar e no convite para criar conta. Esses toques também são só números por dia e não identificam ninguém. A conta criada vindo do uso sem conta recebe uma marca interna dizendo que veio do uso sem conta e por qual motivo.</li>
      <li><b>Erros do app:</b> se alguma tela quebrar no seu aparelho, guardamos um registro técnico do erro (a mensagem, a tela, a versão do app e o tipo de aparelho), <b>sem</b> seu nome, e-mail ou o que você estava vendo, para corrigirmos. Esses registros são apagados em até 90 dias.</li>
      <li><b>Sugestões e pesquisa:</b> as mensagens que você enviar em “Sugestões e problemas” e, se responder, a nota de satisfação (0 a 10) com comentário opcional.</li>
    </ul>
    <p><b>Não coletamos</b> sua localização por GPS, seus contatos, fotos ou arquivos. Não há anúncios, não usamos rastreadores de publicidade e <b>não vendemos seus dados</b>.</p>

    <h2>2. Para que usamos</h2>
    <ul>
      <li>Guardar sua lista e sincronizar entre seus aparelhos.</li>
      <li>Mostrar estatísticas, retrospectiva e sugestões baseadas no que você assiste.</li>
      <li>Fazer funcionar o “Assistir junto”, a bolha e as indicações.</li>
      <li>Enviar avisos que você ativou (episódio novo, temporada nova, indicações).</li>
      <li>Entender, em <b>números gerais</b> (ex.: quantas pessoas usaram na semana), se o app está sendo útil e o que melhorar. Ninguém olha o uso individual de uma pessoa.</li>
      <li>Responder e acompanhar as suas sugestões.</li>
    </ul>
    <p>A base legal é a execução do serviço que você pediu ao criar a conta (art. 7º, V, da LGPD) e, para as notificações, o seu consentimento, que você pode retirar a qualquer momento.</p>

    <h2>3. Quem vê seus dados</h2>
    <ul>
      <li><b>Outras pessoas do app</b> veem apenas o seu apelido e o que você escolher mostrar no Perfil (foto ou avatar, frase e assistindo agora). Isso só aparece para quem está na sua bolha ou assiste junto com você. Nos recursos sociais que você usar, aparece também o seu progresso naquele título ou a sua indicação. Sua lista completa, suas notas e suas configurações são privadas. A exceção é a lista que você escolher compartilhar: quem tiver o link dela vê o nome da lista, o seu apelido e os títulos dela, até você desligar o link (em “Parar de compartilhar”, na própria lista).</li>
      <li><b>Serviços que fazem o app funcionar</b> (operadores):
        <ul>
          <li><b>Supabase</b>: banco de dados e login, onde seus dados ficam guardados.</li>
          <li><b>Google</b>: somente se você escolher entrar com o Google.</li>
          <li><b>TMDB</b>: catálogo de filmes e séries. Recebe as buscas e os títulos consultados, mas não sabe quem você é.</li>
          <li><b>Ingresso.com</b>: consultado pelo nosso servidor com a cidade e o nome do filme, sem identificar você.</li>
          <li><b>Dublagem Wiki</b>: consultada para mostrar dubladores.</li>
          <li><b>Serviço de notificações do navegador</b> (Google, Mozilla ou Apple), para entregar os avisos.</li>
          <li><b>Cloudflare Pages</b> e um repassador de imagens (wsrv.nl): hospedam o app e as imagens e podem registrar dados técnicos, como o endereço IP.</li>
        </ul>
      </li>
    </ul>
    <p>Alguns desses serviços ficam fora do Brasil. Eles são usados somente para fazer o app funcionar, conforme a LGPD.</p>
    <p><b>Doações.</b> Se você escolher apoiar o app por Pix, o pagamento acontece só no app do seu banco. O Pós-Crédito não recebe, não vê e não guarda nenhum dado do pagamento. Como em qualquer Pix, quem recebe vê no extrato o nome de quem pagou, sem ligação com a sua conta no app. Doar não muda o uso dos seus dados: eles seguem sem venda e sem compartilhamento.</p>

    <h2>4. Por quanto tempo guardamos</h2>
    <p>Enquanto sua conta existir. Ao excluir a conta, todos os seus dados são apagados na hora e de forma definitiva. Cópias de segurança técnicas do provedor podem levar alguns dias para serem descartadas.</p>

    <h2>5. Seus direitos</h2>
    <p>Você pode, a qualquer momento:</p>
    <ul>
      <li><b>Ver e baixar</b> seus dados: Perfil → Minha conta → Baixar meus dados.</li>
      <li><b>Corrigir</b> o que quiser diretamente no app.</li>
      <li><b>Excluir</b> tudo: Perfil → Minha conta → Excluir conta.</li>
      <li><b>Desativar</b> as notificações no Perfil.</li>
      <li>Tirar dúvidas ou fazer qualquer outro pedido previsto na LGPD {contact}.</li>
    </ul>

    <h2>6. Segurança</h2>
    <p>A conexão é sempre criptografada (HTTPS) e o banco tem regras que só deixam cada pessoa acessar os próprios dados. Nenhum sistema é 100% seguro; se houver algum incidente que afete você, vamos avisar.</p>

    <h2>7. Menores de idade</h2>
    <p>Se você tem menos de 18 anos, use o app com a autorização de um responsável.</p>

    <h2>8. Mudanças</h2>
    <p>Se esta política mudar, a data no topo será atualizada e, se a mudança for importante, avisaremos no app.</p>
  </>
}

function Terms() {
  return <>
    <h1>Termos de uso</h1>
    <p className="muted sm">Atualizados em {UPDATED}</p>
    <p>Ao criar uma conta ou usar o Pós-Crédito, você concorda com estes termos. Eles são curtos de propósito.</p>

    <h2>1. O app</h2>
    <p>O Pós-Crédito é um app gratuito e independente para registrar o que você assiste, ver estatísticas e acompanhar séries com outras pessoas. Ele não exibe filmes nem séries.</p>

    <h2>2. Apoio voluntário</h2>
    <p>Você pode apoiar os custos do Pós-Crédito com um Pix, no valor que quiser, em Perfil → Apoiar o desenvolvedor. É uma doação voluntária, não uma compra: não libera nenhuma função e não dá nenhuma vantagem. Todo mundo usa tudo, do mesmo jeito. Doar também não muda o uso dos seus dados, que seguem sem venda e sem compartilhamento.</p>

    <h2>3. Sua conta</h2>
    <ul>
      <li>Você é responsável por manter sua senha em segredo.</li>
      <li>Use um apelido, uma foto e uma frase que não ofendam ninguém e não finja ser outra pessoa.</li>
      <li>Você pode excluir sua conta quando quiser, em Perfil → Minha conta.</li>
    </ul>

    <h2>4. Uso permitido</h2>
    <p>Use o app de forma pessoal. Não tente acessar dados de outras pessoas, sobrecarregar o serviço ou usá-lo para enviar spam.</p>

    <h2>5. Informações de terceiros</h2>
    <p>Dados de filmes e séries vêm do TMDB; cinemas, do Ingresso.com; dubladores, da Dublagem Wiki. Eles podem ter erros ou mudar sem aviso. Este app usa a API do TMDB, mas não é endossado nem certificado pelo TMDB. Imagens e marcas pertencem aos seus donos.</p>

    <h2>6. Disponibilidade</h2>
    <p>O app é oferecido “como está”. Fazemos o possível para que funcione bem e seus dados fiquem seguros, mas ele pode ficar fora do ar, mudar ou ter recursos removidos. Recomendamos baixar seus dados de vez em quando.</p>

    <h2>7. Encerramento</h2>
    <p>Contas usadas para abuso podem ser suspensas. Se o app for encerrado, avisaremos com antecedência para você baixar seus dados.</p>

    <h2>8. Lei aplicável</h2>
    <p>Estes termos seguem as leis do Brasil. Dúvidas: {contact}.</p>
  </>
}

export default function Legal({ doc, standalone }) {
  const back = () => (standalone || window.history.length <= 1 ? (location.hash = '#/') : window.history.back())
  return (
    <div className={`page legal ${standalone ? 'standalone' : ''}`}>
      <div className="dtop"><button className="back static" onClick={back} aria-label="Voltar"><Icon d={BACK} /></button></div>
      <article>{doc === 'termos' ? <Terms /> : <Privacy />}</article>
    </div>
  )
}

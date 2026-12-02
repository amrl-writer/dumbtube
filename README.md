# DumbTube

YouTube no estilo **dumbphone** para Android. Você entra com a sua conta (o YouTube Premium continua valendo), mas o app tira o que prende você no scroll:

- **Sem miniaturas**: só título, canal e duração
- **Sem Shorts e sem posts da comunidade**: somem do menu, dos feeds, da busca e das abas dos canais; link de Short abre como vídeo normal
- **Scroll limitado**: 15 vídeos por tela; depois disso, mais 5 só depois de esperar 5 segundos (até 3 vezes)
- **Botão "Algoritmo: OFF"**: abre direto nas Inscrições (em ordem de publicação) e esconde a página Início, os recomendados, a tela final e o autoplay. Pra religar tem uma espera de 3 segundos.
- **Segundo plano**: o vídeo continua tocando com a tela bloqueada, com tocar/pausar na notificação e na tela de bloqueio
- **Assistir mais tarde**: segure o dedo num vídeo da lista pra salvar; na tela do vídeo tem o botão "+ Assistir mais tarde"; a lista fica em ⋯ → Assistir mais tarde
- **Visual minimalista**: tela preta, só texto, sem divisórias, sem avatares e uma barra só no topo com busca (dá pra voltar ao visual normal no menu ⋯)
- Opcional: esconder comentários e deixar a tela em preto e branco

## Instalar

1. No celular, abra a [última versão](https://github.com/amrl-writer/dumbtube/releases/latest) e baixe o `DumbTube.apk`
2. Toque no arquivo e permita instalar apps desta fonte
3. Abra o app, toque em **⋯ → Entrar / trocar de conta** e faça login

O app avisa sozinho quando tem versão nova.

Dá pra abrir links do YouTube direto no DumbTube: no link, escolha "Abrir com DumbTube", ou use Compartilhar → DumbTube.

## Como funciona

É uma WebView do `m.youtube.com` com um script (`app/src/main/assets/dumb.js`) que esconde partes da página e controla o scroll. Não usa API do YouTube nem servidor próprio: é o site oficial, logado com a sua conta, então Premium, histórico, inscrições e playlists funcionam como no navegador.

Cada push no `main` compila o APK pelo GitHub Actions e publica uma release.

## Limitações conhecidas

- O Google às vezes bloqueia login dentro de apps. O DumbTube se identifica como Chrome pra evitar isso; se um dia o login parar de funcionar, abra uma issue.
- Quando o YouTube muda o layout do site, alguma parte pode voltar a aparecer até o script ser atualizado.

## Licença

MIT. Projeto independente, sem vínculo com o YouTube ou o Google.

# Plano de Integração: Kratos — Fantasma de Esparta (DOPAMINA 2D)

Este documento descreve a arquitetura visual, mecânica e técnica para integrar **Kratos** como o 5º lutador jogável do torneio **DOPAMINA**, convertendo a sprite sheet de 22 quadros em um personagem completo com recorte automático transparente, máquina de estados fluida, golpes com as Lâminas do Caos, cinco habilidades especiais mapeadas e sequência de Fatality.

> [!IMPORTANT]
> **Revisão do Usuário & Decisões Críticas**
> Como a etapa interativa de perguntas encontrou uma interrupção do ambiente, este plano adota as opções recomendadas abaixo para sua aprovação antes de iniciar a implementação:
> - **Slot no Elenco DOPAMINA (Recomendado):** Kratos será desbloqueado no 5º slot da grade de seleção (ao lado de Scorpion, Sub-Zero, Warrior e Goku), totalmente jogável por Player 1, Player 2 e CPU.
> - **Mapeamento Direcional dos 5 Especiais (Recomendado):** Todos os 5 quadros da Linha 3 serão jogáveis em combate: Especial Neutro (**Chain Spear**), Especial + Frente (**Spartan Rush**), Especial + Baixo (**Ground Slam**), Especial + Cima (**Spinning Blades**) e Especial + Defesa / Aparar (**Spartan Roar**).
> - **Fatality Assinatura (Recomendado):** *Ira do Caos* — Kratos projeta a corrente flamejante, ergue e crava as Lâminas do Caos no chão com o **Ground Slam** em erupção solar e encerra com o **Spartan Roar** em chamas.
> - **Confirme ou solicite ajustes** neste plano antes que qualquer arquivo do jogo seja alterado.

---

## 1. Visão Geral & Conceito Central

Kratos traz um arquétipo de **brawler agressivo de médio alcance** ao DOPAMINA. Enquanto Scorpion usa arpão linear e Goku foca em projéteis de Ki e teleporte, Kratos domina a distância média com arcos amplos de correntes flamejantes, controle de espaço no chão com explosões ígneas e um contra-ataque espartano explosivo.

Todos os 22 quadros da sprite sheet original serão extraídos dinamicamente com fundo 100% transparente, preservando integralmente os rastros de fogo laranja/dourado, as correntes esticadas e as duas lâminas flutuantes na animação de queda (*Knockdown*).

---

## 2. Experiência do Usuário & Design Visual

### Identidade Visual & Clareza em Arena
Seguindo a paleta de alto contraste do DOPAMINA (arena sombria dominante, silhuetas estruturais nítidas e 10% de acento ígneo de impacto):
- **Recorte Limpo Sem Halos:** Remoção por flood-fill e descontaminação de borda do fundo bege claro (`~RGB 250, 245, 234`), mantendo intactos a pele cinzenta de Kratos, a tatuagem vermelha, o ouro das lâminas e as chamas brilhantes.
- **Proteção de Títulos & Divisórias:** As faixas de texto de seção na esquerda das linhas 2, 3 e 4 (que invadem a faixa vertical superior de certos quadros) e as legendas inferiores serão filtradas antes do agrupamento de componentes para evitar texto residual junto aos sprites.
- **Preservação Multi-Componente:** No quadro *Knockdown* (Linha 4), as duas lâminas soltas no ar acima do corpo caído serão agrupadas dentro do mesmo recorte sem descarte de ilhas desconectadas.
- **Suavização & Ancoragem Firme:** Cada sprite será isolado em um canvas próprio com margem transparente e desenhado com suavização de alta qualidade e ancoragem pelos pés do tronco (ignorando pontas de correntes e chamas para impedir deslizamento horizontal durante os cortes).
- **Feedback Multimídia (Áudio + Visual):** Golpes com as Lâminas do Caos disparam faíscas metálicas, partículas de brasa, flash aditivo de impacto (sem filtros pesados por frame) e efeitos sintetizados via Web Audio para correntes, explosões de fogo e rugido espartano.

### Movimentação, Combate Básico & Especiais
| Categoria | Quadros Mapeados | Comportamento & Controles (P1 / P2) |
| :--- | :--- | :--- |
| **Movimentação & Defesa** | Idle, Walk Forward, Walk Backward, Crouch, Jump, Block | `WASD` ou Setas para andar, agachar, pular/hop e dar **Dash / Wavedash** (duplo toque); tecla de Defesa (`O` / `P2 Block`) ativa postura de guarda em pé ou agachado. |
| **Combate Básico** | Blade Slash (High), Low Punch/Slash, Uppercut, High Kick, Sweep Kick, Jumping Slash | `PUNCH` aplica corte alto (e encadeia para *Low Slash* em combo próximo); `KICK` aplica chute alto; `Baixo + PUNCH` executa *Uppercut* lançador; `Baixo + KICK` executa *Sweep* derrubador; ataques no ar usam *Jumping Slash*. |
| **Especiais (Linha 3)** | Chain Spear, Spartan Rush, Ground Slam, Spinning Blades, Counter / Spartan Roar | **Neutro (`SPECIAL`):** lança a lâmina acorrentada com corrente esticada dinâmica até o alvo.<br>**Frente + `SPECIAL`:** *Spartan Rush* com investida rápida e linhas de velocidade.<br>**Baixo + `SPECIAL`:** *Ground Slam* criando hitbox explosiva de área no solo.<br>**Cima + `SPECIAL`:** *Spinning Blades* com giro duplo flamejante multihit.<br>**Defesa + `SPECIAL`:** *Spartan Roar* com aura de fogo, armadura breve contra projéteis/golpes e onda de repulsão. |
| **Reações & Vitória** | Hit High, Hit Low, Knockdown, Stunned/Dizzy, Victory Pose | Troca automática entre reação alta e baixa conforme a altura do golpe recebido; lâminas flutuantes no Knockdown; estrelas/atordoamento em *Finish Him*; lâminas em chamas na pose de vitória. |

---

## 3. Decisões de Produto & Compromissos

- **Extração por Faixa de Cabeçalho vs. Grade Fixa:** Como as lâminas em chamas e correntes ultrapassam células uniformes (e os títulos das linhas 2–4 invadem o canto superior esquerdo), usar agrupamento por colunas com máscara de cabeçalho garante cortes precisos sem cortar pontas de fogo nem capturar letras.
- **Chain Spear com Corrente Dinâmica vs. Sprite Estático:** Em vez de mover o sprite inteiro do arremesso pelo mapa, separar visualmente a ponta da lâmina acorrentada e renderizar elos de corrente esticados entre a mão de Kratos e o projétil permite alcance variável em toda a tela, mantendo colisão justa e leitura imediata.
- **Espelhamento Automático (`flipX`) com Âncora Corporal:** Calcular o centro horizontal apenas sobre os pixels opacos da faixa inferior/central do corpo impede que a posição de Kratos "pule" para trás ao girar ou estender as lâminas à frente.

---

## 4. Arquitetura Técnica & Estratégia de Dados

```
+-----------------------------------------------------------------------+
|                    KRATOS SPRITE & COMBAT PIPELINE                    |
+-----------------------------------------------------------------------+
|                                                                       |
|  [ Sprite Sheet JPEG 1344x756 ]                                       |
|        |                                                              |
|        v  (Flood-fill Bege + Mascara de Titulos + Decontaminacao)     |
|  [ Isolamento por Linha/Coluna (22 Quadros + Ponta Chain Spear) ]     |
|        |  * Preserva chamas, correntes e laminas flutuantes           |
|        |  * Calcula footAnchorX somente sobre o tronco/pernas         |
|        v                                                              |
|  [ Canvas Isolados (+3px padding) + Cache em Memoria ]                |
|        |                                                              |
|        +----------------------------+----------------------------+    |
|        |                            |                            |    |
|        v                            v                            v    |
|  [ Maquina de Estados ]     [ Hitboxes Dinamicas ]     [ Tela Selecao]|
|  IDLE / WALK / DASH /       * Arcos das Laminas        Slot #5 (P1/P2)|
|  CROUCH / JUMP / BLOCK      * Elos da Chain Spear      Portrait Live  |
|  LOW_SLASH / SPINNING       * Explosao Ground Slam     Emblema Chama  |
|  SPARTAN_RUSH / ROAR        * Aura Spartan Roar                       |
|        |                            |                                 |
|        +-------------+--------------+                                 |
|                      |                                                |
|                      v                                                |
|        [ Loop 60fps + Audio FX + Fatality "Ira do Caos" ]             |
+-----------------------------------------------------------------------+
```

### Estratégia de Integração
1. **Banco de Sprites Dedicado:** Processamento assíncrono no carregamento inicial com pré-aquecimento em cache offscreen, garantindo 60fps constantes sem recomputar pixels durante a luta.
2. **Expansão Tipada de Estados e Projéteis:** Inclusão de `kratos` no registro de lutadores, novos estados de combate específicos (*Ground Slam*, *Spartan Rush*, *Spartan Roar*, *Spinning Blades*) e novo tipo de projétil para a *Chain Spear* com corrente renderizada da mão até a ponta.
3. **Hitboxes Sincronizadas por Frame:** Cada golpe define janelas exatas de *startup*, *active* e *recovery*, expandindo a caixa de colisão para acompanhar a extensão da corrente, o raio bilateral das lâminas giratórias e a onda de fogo no solo.
4. **IA e Tela de Seleção:** O oponente CPU saberá alternar os ataques médios e especiais de Kratos conforme a distância, e a tela de seleção exibirá o retrato animado no 5º slot com seleção completa para P1 e P2.

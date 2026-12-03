// Velvet para o Izanagi — motor de crimes do Velvet 3.0 (copiado de inclusao.html) + análise dos anexos.
// Para atualizar o motor: recopie do inclusao.html o trecho de 'const CRIMES' até o fim de 'descrever' e de 'const UF_TR' até 'crimesDaClassificacao'.
(function (root) {
'use strict';
const CRIMES = [{"lei":"2848","art":121,"par":null,"inc":null,"nome":"homicídio simples","obs":"(matar alguém)"},{"lei":"2848","art":121,"par":"2§","inc":"I","nome":"homicídio qualificado","obs":"mediante paga ou promessa de recompensa, ou por outro motivo torpe"},{"lei":"2848","art":121,"par":"2§","inc":"II","nome":"homicídio qualificado","obs":"(por motivo fútil)"},{"lei":"2848","art":121,"par":"2§","inc":"III","nome":"homicídio qualificado","obs":"(com emprego de veneno, fogo, explosivo, asfixia, tortura ou outro meio insidioso ou cruel, ou de que possa resultar perigo comum)"},{"lei":"2848","art":121,"par":"2§","inc":"IV","nome":"homicídio qualificado","obs":"(à traição, de emboscada, ou mediante dissimulação ou outro recurso que dificulte ou torne impossivel a defesa do ofendido)"},{"lei":"2848","art":121,"par":"2§","inc":"V","nome":"homicídio qualificado","obs":"(para assegurar a execução, a ocultação, a impunidade ou vantagem de outro crime)"},{"lei":"2848","art":121,"par":"3§","inc":null,"nome":"homicídio culposo","obs":null},{"lei":"2848","art":129,"par":null,"inc":null,"nome":"lesão corporal","obs":"(ofender a integridade corporal ou a saúde de outrem)"},{"lei":"2848","art":129,"par":"1§","inc":"I","nome":"lesão corporal de natureza grave","obs":"(incapacidade para as ocupações habituais, por mais de trinta dias)"},{"lei":"2848","art":129,"par":"1§","inc":"II","nome":"lesão corporal de natureza grave","obs":"(perigo de vida)"},{"lei":"2848","art":129,"par":"1§","inc":"III","nome":"lesão corporal de natureza grave","obs":" (debilidade permanente de membro, sentido ou função)"},{"lei":"2848","art":129,"par":"1§","inc":"IV","nome":"lesão corporal de natureza grave","obs":"(aceleração de parto)"},{"lei":"2848","art":129,"par":"3§","inc":null,"nome":"lesão corporal seguida de morte","obs":"(se resulta morte e as circunstâncias evidenciam que o agente não quís o resultado, nem assumiu o risco de produzí-lo)"},{"lei":"2848","art":129,"par":"6§","inc":null,"nome":"lesão corporal culposa","obs":null},{"lei":"2848","art":129,"par":"9§","inc":null,"nome":"violência doméstica","obs":"(se a lesão for praticada contra ascendente, descendente, irmão, cônjuge ou companheiro, ou com quem conviva ou tenha convivido, ou ainda, prevalecendo-se o agente das relações domésticas, de coabitação ou de hospitalidade)"},{"lei":"2848","art":129,"par":"11§","inc":null,"nome":"violência doméstica","obs":"se o crime for cometido contra pessoa portadora de deficiência"},{"lei":"2848","art":132,"par":null,"inc":null,"nome":"perigo para a vida ou saúde de outrem","obs":"(expor a vida ou a saúde de outrem a perigo direto e iminente)"},{"lei":"2848","art":133,"par":null,"inc":null,"nome":"abandono de incapaz","obs":"(abandonar pessoa que está sob seu cuidado, guarda, vigilância ou autoridade, e, por qualquer motivo, incapaz de defender-se dos riscos resultantes do abandono)"},{"lei":"2848","art":136,"par":null,"inc":null,"nome":"maus-tratos","obs":"(expor a perigo a vida ou a saúde de pessoa sob sua autoridade, guarda ou vigilância, para fim de educação, ensino, tratamento ou custódia, quer privando-a de alimentação ou cuidados indispensáveis, quer sujeitando-a a trabalho excessivo ou inadequado, quer abusando de meios de correção ou disciplina)"},{"lei":"2848","art":137,"par":null,"inc":null,"nome":"rixa","obs":"(participar de rixa, salvo para separar os contendores)"},{"lei":"2848","art":138,"par":null,"inc":null,"nome":"calúnia","obs":"(caluniar alguém, imputando-lhe falsamente fato definido como crime)"},{"lei":"2848","art":139,"par":null,"inc":null,"nome":"difamação","obs":"(difamar alguém, imputando-lhe fato ofensivo à sua reputação)"},{"lei":"2848","art":140,"par":null,"inc":null,"nome":"injúria","obs":"(injuriar alguém, ofendendo-lhe a dignidade ou o decoro)"},{"lei":"2848","art":146,"par":null,"inc":null,"nome":"constrangimento ilegal","obs":"(constranger alguém, mediante violência ou grave ameaça, ou depois de lhe haver reduzido, por qualquer outro meio, a capacidade de resistência, a não fazer o que a lei permite, ou a fazer o que ela não manda)"},{"lei":"2848","art":147,"par":null,"inc":null,"nome":"ameaça","obs":"(ameaçar alguém, por palavra, escrito ou gesto, ou qualquer outro meio simbólico, de causar-lhe mal injusto e grave)"},{"lei":"2848","art":148,"par":null,"inc":null,"nome":"sequestro e cárcere privado","obs":"(privar alguém de sua liberdade, mediante sequestro ou cárcere privado)"},{"lei":"2848","art":150,"par":null,"inc":null,"nome":"violação de domicílio","obs":"(entrar ou permanecer, clandestina ou astuciosamente, ou contra a vontade expressa ou tácita de quem de direito, em casa alheia ou em suas dependências)"},{"lei":"2848","art":155,"par":null,"inc":null,"nome":"furto","obs":"(subtrair, para si ou para outrem, coisa alheia móvel)"},{"lei":"2848","art":155,"par":"4§","inc":null,"nome":"furto qualificado","obs":null},{"lei":"2848","art":155,"par":"4§","inc":"I","nome":"furto qualificado","obs":"(com destruição ou rompimento de obstáculo à subtração da coisa)"},{"lei":"2848","art":155,"par":"4§","inc":"II","nome":"furto qualificado","obs":"(com abuso de confiança, ou mediante fraude, escalada ou destreza)"},{"lei":"2848","art":155,"par":"4§","inc":"III","nome":"furto qualificado","obs":"(com emprego de chave falsa)"},{"lei":"2848","art":155,"par":"4§","inc":"IV","nome":"furto qualificado","obs":"(mediante concurso de duas ou mais pessoas)"},{"lei":"2848","art":157,"par":null,"inc":null,"nome":"roubo","obs":"(subtrair coisa móvel alheia, para si ou para outrem, mediante grave ameaça ou violência a pessoa, ou depois de havê-la, por qualquer meio, reduzido à impossibilidade de resistência)"},{"lei":"2848","art":157,"par":"2§","inc":null,"nome":"roubo","obs":"(subtrair coisa móvel alheia, para si ou para outrem, mediante grave ameaça ou violência a pessoa, ou depois de havê-la, por qualquer meio, reduzido à impossibilidade de resistência)"},{"lei":"2848","art":157,"par":"2§","inc":"I","nome":"roubo","obs":"(se a violência ou ameaça é exercida com emprego de arma)"},{"lei":"2848","art":157,"par":"2§","inc":"II","nome":"roubo","obs":"(se há o concurso de duas ou mais pessoas)"},{"lei":"2848","art":157,"par":"2§","inc":"III","nome":"roubo","obs":"(se a vítima está em serviço de transporte de valores e o agente conhece tal circunstância)"},{"lei":"2848","art":157,"par":"2§","inc":"IV","nome":"roubo","obs":"(se a subtração for de veículo automotor que venha a ser transportado para outro Estado ou para o Exterior)"},{"lei":"2848","art":157,"par":"2§","inc":"V","nome":"roubo","obs":"(se o agente mantém a vítima em seu poder, restringindo sua liberdade)"},{"lei":"2848","art":158,"par":null,"inc":null,"nome":"extorsão","obs":"(constranger alguém, mediante violência ou grave ameaça, e com o intuito de obter para si ou para outrem indevida vantagem econômica, a fazer, tolerar que se faça ou deixar de fazer alguma coisa)"},{"lei":"2848","art":163,"par":null,"inc":null,"nome":"dano","obs":"(destruir, inutilizar ou deteriorar coisa alheia)"},{"lei":"2848","art":163,"par":null,"inc":"I","nome":"dano qualificado","obs":"(com violência à pessoa ou grave ameaça)"},{"lei":"2848","art":163,"par":null,"inc":"II","nome":"dano qualificado","obs":"(com emprego de substância inflamável ou explosiva, se o fato não constitui crime mais grave)"},{"lei":"2848","art":163,"par":null,"inc":"III","nome":"dano qualificado","obs":"(contra o patrimônio da União, de Estado, do Distrito Federal, de Município ou de autarquia, fundação pública, empresa pública, sociedade de economia mista ou empresa concessionária de serviços públicos)"},{"lei":"2848","art":163,"par":null,"inc":"IV","nome":"dano qualificado","obs":"(por motivo egoístico ou com prejuízo considerável para a vítima)"},{"lei":"2848","art":168,"par":null,"inc":null,"nome":"apropriação indébita","obs":"(apropriar-se de coisa alheia móvel, de que tem a posse ou a detenção)"},{"lei":"2848","art":168,"par":null,"inc":"I","nome":"apropriação indébita","obs":"(em depósito necessário)"},{"lei":"2848","art":168,"par":null,"inc":"II","nome":"apropriação indébita","obs":"(na qualidade de tutor, curador, síndico, liquitário, inventáriante, testamenteiro ou depositário judicial)"},{"lei":"2848","art":168,"par":null,"inc":"III","nome":"apropriação indébita","obs":"(em razão de ofício, emprego ou profissão)"},{"lei":"2848","art":171,"par":null,"inc":null,"nome":"estelionato","obs":"(obter, para si ou para outrem, vantagem ilícita, em prejuízo alheio, induzindo ou mantendo alguém em erro, mediante artifício, ardil, ou qualquer outro meio fraudulento)"},{"lei":"2848","art":180,"par":null,"inc":null,"nome":"receptação","obs":"(adquirir, receber, transportar, conduzir ou ocultar, em proveito próprio ou alheio, coisa que sabe ser produto de crime, ou influir para que terceiro, de boa-fé, a adquira, receba ou oculte)"},{"lei":"2848","art":180,"par":"1§","inc":null,"nome":"receptação qualificada","obs":"(adquirir, receber, transportar, conduzir, ocultar, ter em depósito, desmontar, montar, remontar, vender, expor à venda, ou de qualquer forma utilizar, em proveito próprio ou alheio, no exercício de atividade comercial ou industrial, coisa que deve saber ser produto de crime)"},{"lei":"2848","art":180,"par":"2§","inc":null,"nome":"receptação qualificada","obs":"(equipara-se à atividade comercial, para efeito do parágrafo anterior, qualquer forma de comércio irregular ou clandestino, inclusive o exercício em residência)"},{"lei":"2848","art":180,"par":"3§","inc":null,"nome":"receptação culposa","obs":"(adquirir ou receber coisa que, por sua natureza ou pela desproporção entre o valor e o preço, ou pela condição de quem a oferece, deve presumir-se obtida por meio criminoso)"},{"lei":"2848","art":184,"par":null,"inc":null,"nome":"violação de direito autoral","obs":"(violar direitos de autor e os que lhe são conexos)"},{"lei":"2848","art":213,"par":null,"inc":null,"nome":"estupro","obs":"(constranger alguém, mediante violência ou grave ameaça, a ter conjunção carnal ou a praticar ou permitir que com ele se pratique outro ato libidinoso)"},{"lei":"2848","art":213,"par":"1§","inc":null,"nome":"estupro","obs":"(se da conduta resulta lesão corporal de natureza grave ou se a vítima é menor de 18 (dezoito) ou maior de 14 (catorze) anos)"},{"lei":"2848","art":214,"par":null,"inc":null,"nome":"atentado violento ao pudor","obs":"(constranger alguém, mediante violência ou grave ameaça, a praticar ou permitir que com ele se pratique ato libidinoso diverso da conjunção carnal)"},{"lei":"2848","art":215,"par":null,"inc":null,"nome":"violação sexual mediante fraude    ","obs":"(ter conjunção carnal ou praticar outro ato libidinoso com alguém, mediante fraude ou outro meio que impeça ou dificulte a livre manifestação de vontade da vítima)"},{"lei":"2848","art":217,"par":"A","inc":null,"nome":"estupro de vulnerável","obs":"(ter conjunção carnal ou praticar outro ato libidinoso com menor de 14 (catorze) anos)"},{"lei":"2848","art":217,"par":null,"inc":null,"nome":"sedução","obs":"(seduzir mulher virgem, menor de dezoito anos e maior de quatorze, e ter com ela conjunção carnal, aproveitando-se de sua inexperiência ou justificável confiança)"},{"lei":"2848","art":244,"par":null,"inc":null,"nome":"abandono material","obs":"(deixar, sem justa causa, de prover a subsistência do cônjuge, ou de filho menor de 18 (dezoito) anos ou inapto para o trabalho, ou de ascendente inválido ou maior de 60 (sessenta) anos, não lhes proporcionando os recursos necessários ou faltando ao pagamento de pensão alimentícia judicialmente acordada, fixada ou majorada; deixar, sem justa causa, de socorrer descendente ou ascendente, gravemente enfermo)"},{"lei":"2848","art":250,"par":null,"inc":null,"nome":"incêndio","obs":"(causar incêndio, expondo a perigo a vida, a integridade física ou o patrimônio de outrem)"},{"lei":"2848","art":288,"par":null,"inc":null,"nome":"associação criminosa ","obs":"(associarem-se 3 (três) ou mais pessoas, para o fim específico de cometer crimes)"},{"lei":"2848","art":289,"par":null,"inc":null,"nome":"moeda falsa","obs":"(falsificar, fabricando-a ou alterando-a, moeda metálica ou papel-moeda de curso legal no país ou no estrangeiro)"},{"lei":"2848","art":297,"par":null,"inc":null,"nome":"falsificação de documento público","obs":"(falsificar, no todo ou em parte, documento público, ou alterar documento público verdadeiro)"},{"lei":"2848","art":298,"par":null,"inc":null,"nome":"falsificação de documento particular","obs":"(falsificar, no todo ou em parte, documento particular ou alterar documento particular verdadeiro)"},{"lei":"2848","art":299,"par":null,"inc":null,"nome":"falsidade ideológica","obs":"(omitir, em documento público ou particular, declaração que dele devia constar, ou nele inserir ou fazer inserir declaração falsa ou diversa da que devia ser escrita, com o fim de prejudicar direito, criar obrigação ou alterar a verdade sobre fato juridicamente relevante)"},{"lei":"2848","art":304,"par":null,"inc":null,"nome":"uso de documento falso ","obs":"(fazer uso de qualquer dos papéis falsificados ou alterados)"},{"lei":"2848","art":307,"par":null,"inc":null,"nome":"falsa identidade","obs":"(atribuir-se ou atribuir a terceiro falsa identidade para obter vantagem, em proveito próprio ou alheio, ou para causar dano a outrem)"},{"lei":"2848","art":329,"par":null,"inc":null,"nome":"resistência","obs":"(opor-se à execução de ato legal, mediante violência ou ameaça a funcionário competente para executá-lo ou a quem lhe esteja prestando auxílio)"},{"lei":"2848","art":330,"par":null,"inc":null,"nome":"desobediência","obs":"(desobedecer a ordem legal de funcionário público)"},{"lei":"2848","art":331,"par":null,"inc":null,"nome":"desacato","obs":"(desacatar funcionário público no exercício da função ou em razão dela)"},{"lei":"2848","art":333,"par":null,"inc":null,"nome":"corrupção ativa","obs":"(oferecer ou prometer vantagem indevida a funcionário público, para determiná-lo a praticar, omitir ou retardar ato de ofício)"},{"lei":"2848","art":345,"par":null,"inc":null,"nome":"exercício arbitrário das próprias razões","obs":"(fazer justiça pelas próprias mãos, para satisfazer pretensão, embora legítima, salvo quando a lei o permite)"},{"lei":"2848","art":350,"par":null,"inc":null,"nome":"exercício arbitrário ou abuso de poder","obs":"(ordenar ou executar medida privativa de liberdade individual, sem as formalidades legais ou com abuso de poder)"},{"lei":"6368","art":12,"par":null,"inc":null,"nome":"tráfico de entorpecente","obs":"(importar ou exportar, remeter, preparar, produzir, fabricar, adquirir, vender, expor à venda ou oferecer, fornecer ainda que gratuitamente, ter em depósito, transportar, trazer consigo, guardar, prescrever, ministrar ou entregar, de qualquer forma, a consumo substância entorpecente ou que determine dependência física ou psíquica, sem autorização ou em desacordo com determinação legal ou regulamentar)"},{"lei":"6368","art":14,"par":null,"inc":null,"nome":"associação ao tráfico","obs":"(associarem-se 2 (duas) ou mais pessoas para o fim de praticar, reiteradamente ou não)"},{"lei":"6368","art":16,"par":null,"inc":null,"nome":"porte de entorpecente","obs":"(adquirir, guardar ou trazer consigo, para o uso próprio, substância entorpecente ou que determine dependência física ou psíquica, sem autorização ou em desacordo com determinação legal ou regulamentar)"},{"lei":"11343","art":28,"par":null,"inc":null,"nome":"porte de entorpecente","obs":"(quem adquirir, guardar, tiver em depósito, transportar ou trouxer consigo, para consumo pessoal, drogas sem autorização ou em desacordo com determinação legal ou regulamentar)"},{"lei":"11343","art":33,"par":null,"inc":null,"nome":"tráfico de entorpecente","obs":"(importar, exportar, remeter, preparar, produzir, fabricar, adquirir, vender, expor à venda, oferecer, ter em depósito, transportar, trazer consigo, guardar, prescrever, ministrar, entregar a consumo ou fornecer drogas, ainda que gratuitamente, sem autorização ou em desacordo com determinação legal ou regulamentar)"},{"lei":"11343","art":34,"par":null,"inc":null,"nome":"tráfico de entorpecente","obs":"(fabricar, adquirir, utilizar, transportar, oferecer, vender, distribuir, entregar a qualquer título, possuir, guardar ou fornecer, ainda que gratuitamente, maquinário, aparelho, instrumento ou qualquer objeto destinado à fabricação, preparação, produção ou transformação de drogas, sem autorização ou em desacordo com determinação legal ou regulamentar)"},{"lei":"11343","art":35,"par":null,"inc":null,"nome":"associação ao tráfico","obs":"(associarem-se duas ou mais pessoas para o fim de praticar, reiteradamente ou não)"},{"lei":"11343","art":36,"par":null,"inc":null,"nome":"tráfico de entorpecente","obs":"(financiar ou custear a prática de qualquer dos crimes previstos)"},{"lei":"11343","art":40,"par":null,"inc":"I","nome":"tráfico de entorpecente","obs":"(a natureza, a procedência da substância ou do produto apreendido e as circunstâncias do fato evidenciarem a transnacionalidade do delito)"},{"lei":"11343","art":40,"par":null,"inc":"II","nome":"tráfico de entorpecente","obs":"(o agente praticar o crime prevalecendo-se de função pública ou no desempenho de missão de educação, poder familiar, guarda ou vigilância)"},{"lei":"11343","art":40,"par":null,"inc":"III","nome":"tráfico de entorpecente","obs":"(a infração tiver sido cometida nas dependências ou imediações de estabelecimentos prisionais, de ensino ou hospitalares, de sedes de entidades estudantis, sociais, culturais, recreativas, esportivas, ou beneficentes, de locais de trabalho coletivo, de recintos onde se realizem espetáculos ou diversões de qualquer natureza, de serviços de tratamento de dependentes de drogas ou de reinserção social, de unidades militares ou policiais ou em transportes públicos)"},{"lei":"11343","art":40,"par":null,"inc":"IV","nome":"tráfico de entorpecente","obs":"(o crime tiver sido praticado com violência, grave ameaça, emprego de arma de fogo, ou qualquer processo de intimidação difusa ou coletiva)"},{"lei":"11343","art":40,"par":null,"inc":"V","nome":"tráfico de entorpecente","obs":"(caracterizado o tráfico entre Estados da Federação ou entre estes e o Distrito Federal)"},{"lei":"11343","art":40,"par":null,"inc":"VI","nome":"tráfico de entorpecente","obs":"(sua prática envolver ou visar a atingir criança ou adolescente ou a quem tenha, por qualquer motivo, diminuída ou suprimida a capacidade de entendimento e determinação)"},{"lei":"11343","art":40,"par":null,"inc":"VII","nome":"tráfico de entorpecente","obs":"(o agente financiar ou custear a prática do crime)"},{"lei":"9437","art":10,"par":null,"inc":null,"nome":"porte de arma","obs":"(possuir, deter, portar, fabricar, adquirir, vender, alugar, espor à venda ou fornecer, receber, ter em depósito, transportar, ceder, ainda que gratuitamente, emprestar, remeter, empregar, manter sob guarda e ocultar arma de fogo, de uso permitido, sem autorização e em desacordo com determinação legal ou regulamentar)"},{"lei":"10826","art":12,"par":null,"inc":null,"nome":"posse irregular de arma de fogo de uso permitido","obs":"(possuir ou manter sob sua guarda arma de fogo, acessório ou munição, de uso permitido, em desacordo com determinação legal ou regulamentar, no interior de sua residência ou dependência desta, ou, ainda no seu local de trabalho, desde que seja o titular ou o responsável legal do estabelecimento ou empresa)"},{"lei":"10826","art":14,"par":null,"inc":null,"nome":"porte ilegal de arma de fogo de uso permitido","obs":"(portar, deter, adquirir, fornecer, receber, ter em depósito, transportar, ceder, ainda que gratuitamente, emprestar, remeter, empregar, manter sob guarda ou ocultar arma de fogo, acessório ou munição, de uso permitido, sem autorização e em desacordo com determinação legal ou regulamentar)"},{"lei":"10826","art":15,"par":null,"inc":null,"nome":"disparo de arma de fogo","obs":"(disparar arma de fogo ou acionar munição em lugar habitado ou em suas adjacências, em via pública ou em direção a ela, desde que essa conduta não tenha como finalidade a prática de outro crime)"},{"lei":"10826","art":16,"par":null,"inc":null,"nome":"posse ou porte ilegal de arma de fogo de uso restrito","obs":"(possuir, deter, portar, adquirir, fornecer, receber, ter em depósito, transportar, ceder, ainda que gratuitamente, emprestar, remeter, empregar, manter sob sua guarda ou ocultar arma de fogo, acessório ou munição de uso proibido ou restrito, sem autorização e em desacordo com determinação legal ou regulamentar)"},{"lei":"10826","art":16,"par":"1§","inc":"I","nome":"posse ou porte ilegal de arma de fogo de uso restrito","obs":"(suprimir ou alterar marca, numeração ou qualquer sinal de identificação de arma de fogo ou artefato)"},{"lei":"10826","art":16,"par":"1§","inc":"II","nome":"posse ou porte ilegal de arma de fogo de uso restrito","obs":"(modificar as características de arma de fogo, de forma a torná-la equivalente a arma de fogo de uso proibido ou restrito ou para fins de dificultar ou de qualquer modo induzir a erro autoridade policial, perito ou juiz)"},{"lei":"10826","art":16,"par":"1§","inc":"III","nome":"posse ou porte ilegal de arma de fogo de uso restrito","obs":"(possuir, detiver, fabricar ou empregar artefato explosivo ou incendiário, sem autorização ou em desacordo com determinação legal ou regulamentar)"},{"lei":"10826","art":16,"par":"1§","inc":"IV","nome":"posse ou porte ilegal de arma de fogo de uso restrito","obs":"(portar, possuir, adquirir, transportar ou fornecer arma de fogo com numeração, marca ou qualquer outro sinal de identificação raspado, suprimido ou adulterado)"},{"lei":"10826","art":16,"par":"1§","inc":"V","nome":"posse ou porte ilegal de arma de fogo de uso restrito","obs":"(vender, entregar ou fornecer, ainda que gratuitamente, arma de fogo, acessório, munição ou explosivo a criança ou adolescente)"},{"lei":"10826","art":16,"par":"1§","inc":"VI","nome":"posse ou porte ilegal de arma de fogo de uso restrito","obs":"(produzir, recarregar ou reciclar, sem autorização legal, ou adulterar, de qualquer forma, munição ou explosivo)"},{"lei":"8069","art":244,"par":null,"inc":null,"nome":"venda ou entrega de fogos de artifício a criança ou adolescente","obs":"Vender, fornecer ainda que gratuitamente ou entregar, de qualquer forma, a criança ou adolescente fogos de estampido ou de artifício, exceto aqueles que, pelo seu reduzido potencial, sejam incapazes de provocar qualquer dano físico em caso de utilização indevida:"},{"lei":"8069","art":244,"par":"B","inc":null,"nome":"corromper ou facilitar a corrupção de menor de 18 (dezoito) anos, com ele praticando infração penal ou induzindo-o a praticá-la","obs":null},{"lei":"11340","art":5,"par":null,"inc":null,"nome":"violência doméstica e familiar contra a mulher","obs":"(qualquer ação ou omissão baseada no gênero que lhe cause morte, lesão, sofrimento físico, sexual ou psicológico e dano moral ou patrimonial)"},{"lei":"11340","art":5,"par":null,"inc":"I","nome":"violência doméstica e familiar contra a mulher","obs":"(no âmbito da unidade doméstica, compreendida como o espaço de convívio permanente de pessoas, com ou sem vínculo familiar, inclusive as esporadicamente agregadas)"},{"lei":"11340","art":5,"par":null,"inc":"II","nome":"violência doméstica e familiar contra a mulher","obs":"(no âmbito da família, compreendida como a comunidade formada por indivíduos que são ou se consideram aparentados, unidos por laços naturais, por afinidade ou por vontade expressa)"},{"lei":"11340","art":5,"par":null,"inc":"III","nome":"violência doméstica e familiar contra a mulher","obs":"(em qualquer relação íntima de afeto, na qual o agressor conviva ou tenha convivido com a ofendida, independentemente de coabitação)"},{"lei":"11340","art":7,"par":null,"inc":"I","nome":"violência doméstica e familiar contra a mulher","obs":"(a violência física, entendida como qualquer conduta que ofenda sua integridade ou saúde corporal)"},{"lei":"11340","art":7,"par":null,"inc":"II","nome":"violência doméstica e familiar contra a mulher","obs":"(a violência psicológica, entendida como qualquer conduta que lhe cause dano emocional e diminuição da auto-estima ou que lhe prejudique e perturbe o pleno desenvolvimento ou que vise degradar ou controlar suas ações, comportamentos, crenças e decisões, mediante ameaça, constrangimento, humilhação, manipulação, isolamento, vigilância constante, perseguição contumaz, insulto, chantagem, ridicularização, exploração e limitação do direito de ir e vir ou qualquer outro meio que lhe cause prejuízo à saúde psicológica e à autodeterminação)"},{"lei":"11340","art":7,"par":null,"inc":"III","nome":"violência doméstica e familiar contra a mulher","obs":"(a violência sexual, entendida como qualquer conduta que a constranja a presenciar, a manter ou a participar de relação sexual não desejada, mediante intimidação, ameaça, coação ou uso da força; que a induza a comercializar ou a utilizar, de qualquer modo, a sua sexualidade, que a impeça de usar qualquer método contraceptivo ou que a force ao matrimônio, à gravidez, ao aborto ou à prostituição, mediante coação, chantagem, suborno ou manipulação; ou que limite ou anule o exercício de seus direitos sexuais e reprodutivos)"},{"lei":"11340","art":7,"par":null,"inc":"IV","nome":"violência doméstica e familiar contra a mulher","obs":"(a violência patrimonial, entendida como qualquer conduta que configure retenção, subtração, destruição parcial ou total de seus objetos, instrumentos de trabalho, documentos pessoais, bens, valores e direitos ou recursos econômicos, incluindo os destinados a satisfazer suas necessidades)"},{"lei":"11340","art":7,"par":null,"inc":"V","nome":"violência doméstica e familiar contra a mulher","obs":"(a violência moral, entendida como qualquer conduta que configure calúnia, difamação ou injúria)"},{"lei":"11340","art":24,"par":"A","inc":null,"nome":"violência doméstica e familiar contra a mulher","obs":"(descumprir medidas protetivas de urgência)"},{"lei":"9503","art":302,"par":null,"inc":null,"nome":"praticar homicídio culposo na direção de veículo automotor","obs":null},{"lei":"9503","art":302,"par":"1§","inc":"I","nome":"praticar homicídio culposo na direção de veículo automotor","obs":"(não possuir Permissão para Dirigir ou Carteira de Habilitação)"},{"lei":"9503","art":302,"par":"1§","inc":"II","nome":"praticar homicídio culposo na direção de veículo automotor","obs":"(praticá-lo em faixa de pedestres ou na calçada)"},{"lei":"9503","art":302,"par":"1§","inc":"III","nome":"praticar homicídio culposo na direção de veículo automotor","obs":"(deixar de prestar socorro, quando possível fazê-lo sem risco pessoal, à vítima do acidente)"},{"lei":"9503","art":302,"par":"1§","inc":"IV","nome":"praticar homicídio culposo na direção de veículo automotor","obs":"(no exercício de sua profissão ou atividade, estiver conduzindo veículo de transporte de passageiros)"},{"lei":"9503","art":303,"par":null,"inc":null,"nome":"praticar lesão corporal culposa na direção de veículo automotor","obs":null},{"lei":"9503","art":304,"par":null,"inc":null,"nome":"deixar o condutor do veículo, na ocasião do acidente, de prestar imediato socorro à vítima, ou, não podendo fazê-lo diretamente, por justa causa, deixar de solicitar auxílio da autoridade pública","obs":null},{"lei":"9503","art":305,"par":null,"inc":null,"nome":"afastar-se o condutor do veículo do local do acidente, para fugir à responsabilidade penal ou civil que lhe possa ser atribuída","obs":null},{"lei":"9503","art":306,"par":null,"inc":null,"nome":"conduzir veículo automotor com capacidade psicomotora alterada em razão da influência de álcool ou de outra substância psicoativa que determine dependência","obs":null},{"lei":"9503","art":306,"par":"1§","inc":"I","nome":"(concentração igual ou superior a 6 decigramas de álcool por litro de sangue ou igual ou superior a 0,3 miligrama de álcool por litro de ar alveolar)","obs":null},{"lei":"9503","art":306,"par":"1§","inc":"II","nome":"(sinais que indiquem, na forma disciplinada pelo Contran, alteração da capacidade psicomotora)","obs":null},{"lei":"9503","art":307,"par":null,"inc":null,"nome":"violar a suspensão ou a proibição de se obter a permissão ou a habilitação para dirigir veículo automotor","obs":null},{"lei":"9503","art":309,"par":null,"inc":null,"nome":"dirigir veículo automotor, em via pública, sem a devida Permissão para Dirigir ou Habilitação ou, ainda, se cassado o direito de dirigir, gerando perigo de dano","obs":null},{"lei":"9503","art":310,"par":null,"inc":null,"nome":"permitir, confiar ou entregar a direção de veículo automotor a pessoa não habilitada, com habilitação cassada ou com o direito de dirigir suspenso, ou, ainda, a quem, por seu estado de saúde, física ou mental, ou por embriaguez, não esteja em condições de conduzi-lo com segurança","obs":null},{"lei":"9503","art":311,"par":null,"inc":null,"nome":"Trafegar em velocidade incompatível com a segurança nas proximidades de escolas, hospitais, estações de embarque e desembarque de passageiros, logradouros estreitos, ou onde haja grande movimentação ou concentração de pessoas, gerando perigo de dano","obs":null},{"lei":"3688","art":19,"par":null,"inc":null,"nome":"porte de arma","obs":"(trazer consigo arma fora de casa ou de dependência desta, sem licença da autoridade)"},{"lei":"3688","art":21,"par":null,"inc":null,"nome":"praticar vias de fato contra alguém","obs":null},{"lei":"3688","art":28,"par":null,"inc":null,"nome":"disparar arma de fogo em lugar habitado ou em suas adjacências, em via pública ou em direção a ela","obs":null},{"lei":"3688","art":31,"par":null,"inc":null,"nome":"deixar em liberdade, confiar à guarda de pessoa inexperiente, ou não guardar com a devida cautela animal perigoso","obs":null},{"lei":"3688","art":32,"par":null,"inc":null,"nome":"dirigir, sem a devida habilitação, veículo na via pública, ou embarcação a motor em aguas públicas","obs":null},{"lei":"3688","art":34,"par":null,"inc":null,"nome":"dirigir veículos na via pública, ou embarcações em águas públicas, pondo em perigo a segurança alheia","obs":null},{"lei":"3688","art":42,"par":null,"inc":null,"nome":"perturbar alguém, o trabalho ou o sossego alheios","obs":null},{"lei":"3688","art":42,"par":null,"inc":"I","nome":"perturbar alguém, o trabalho ou o sossego alheios","obs":"(com gritaria ou algazarra)"},{"lei":"3688","art":42,"par":null,"inc":"II","nome":"perturbar alguém, o trabalho ou o sossego alheios","obs":"(exercendo profissão incômoda ou ruidosa, em desacordo com as prescrições legais)"},{"lei":"3688","art":42,"par":null,"inc":"III","nome":"perturbar alguém, o trabalho ou o sossego alheios","obs":"(abusando de instrumentos sonoro ou sinais acústicos)"},{"lei":"3688","art":42,"par":null,"inc":"IV","nome":"perturbar alguém, o trabalho ou o sossego alheios","obs":"(provocando ou não procurando impedir barulho produzido por animal de tem a guarda)"},{"lei":"3688","art":45,"par":null,"inc":null,"nome":"fingir-se funcionário público","obs":null},{"lei":"3688","art":50,"par":null,"inc":null,"nome":"estabelecer ou explorar jogo de azar em lugar público ou acessível ao público, mediante o pagamento de entrada ou sem ele ","obs":null},{"lei":"3688","art":65,"par":null,"inc":null,"nome":"molestar alguém ou perturbar-lhe a tranquilidade, por acinte ou por motivo reprovavel","obs":null},{"lei":"2848","art":121,"par":"1§","inc":null,"nome":"homicídio privilegiado","obs":"(se o agente comete o crime impelido por motivo de relevante valor social ou moral, ou sob o domínio de violenta emoção, logo em seguida a injusta provocação da vítima)"},{"lei":"2848","art":121,"par":"2§","inc":"VI","nome":"feminicídio","obs":null},{"lei":"2848","art":121,"par":"2§","inc":"VII","nome":"homicídio qualificado","obs":"(contra autoridade ou agente da Constituição Federal, integrantes do sistema prisional e da Força Nacional de Segurança Pública, no exercício da função ou em decorrência dela, ou contra seu cônjuge, companheiro ou parente consanguíneo até terceiro grau)"},{"lei":"2848","art":121,"par":"2§","inc":"VIII","nome":"homicídio qualificado","obs":"(com emprego de arma de fogo de uso restrito ou proibido)"},{"lei":"2848","art":121,"par":"2§","inc":"IX","nome":"homicídio qualificado","obs":"(contra menor de 14 (quatorze) anos)"},{"lei":"2848","art":121,"par":"A","inc":null,"nome":"feminicídio","obs":null},{"lei":"2848","art":122,"par":null,"inc":null,"nome":"induzimento, instigação ou auxílio a suicídio ou a automutilação","obs":null},{"lei":"2848","art":123,"par":null,"inc":null,"nome":"infanticídio","obs":null},{"lei":"2848","art":124,"par":null,"inc":null,"nome":"aborto provocado pela gestante ou com seu consentimento","obs":null},{"lei":"2848","art":125,"par":null,"inc":null,"nome":"aborto provocado por terceiro","obs":null},{"lei":"2848","art":126,"par":null,"inc":null,"nome":"aborto provocado por terceiro","obs":null},{"lei":"2848","art":129,"par":"2§","inc":"I","nome":"lesão corporal de natureza gravíssima","obs":"(se resulta em incapacidade permanente para o trabalho)"},{"lei":"2848","art":129,"par":"2§","inc":"II","nome":"lesão corporal de natureza gravíssima","obs":"(se resulta em enfermidade incurável)"},{"lei":"2848","art":129,"par":"2§","inc":"III","nome":"lesão corporal de natureza gravíssima","obs":"(perda ou inutilização do membro, sentido ou função)"},{"lei":"2848","art":129,"par":"2§","inc":"IV","nome":"lesão corporal de natureza gravíssima","obs":"(se resulta em deformidade permanente)"},{"lei":"2848","art":129,"par":"2§","inc":"V","nome":"lesão corporal de natureza gravíssima","obs":"(se resulta em aborto)"},{"lei":"2848","art":129,"par":"10§","inc":null,"nome":"lesão corporal","obs":null},{"lei":"2848","art":129,"par":"13§","inc":null,"nome":"violência doméstica","obs":"(se o crime é cometido contra a mulher por razões da condição do sexo feminino)"},{"lei":"2848","art":130,"par":null,"inc":null,"nome":"perigo de contágio venéreo","obs":null},{"lei":"2848","art":131,"par":null,"inc":null,"nome":"perigo de contágio de moléstia grave","obs":null},{"lei":"2848","art":134,"par":null,"inc":null,"nome":"exposição ou abandono de recém-nascido","obs":null},{"lei":"2848","art":135,"par":null,"inc":null,"nome":"omissão de socorro","obs":null},{"lei":"2848","art":135,"par":"A","inc":null,"nome":"condicionamento de atendimento médico-hospitalar emergencial","obs":null},{"lei":"2848","art":140,"par":"3§","inc":null,"nome":"injúria","obs":"(se a injúria consiste na utilização de elementos referentes a religião ou à condição de pessoa idosa ou com deficiência)"},{"lei":"2848","art":147,"par":"A","inc":null,"nome":"perseguição","obs":null},{"lei":"2848","art":147,"par":"B","inc":null,"nome":"violência psicológica contra a mulher","obs":null},{"lei":"2848","art":148,"par":"1§","inc":"I","nome":"sequestro e cárcere privado","obs":"(se a vítima é ascendente, descendente, cônjuge ou companheiro do agente ou maior de 60 (sessenta) anos)"},{"lei":"2848","art":148,"par":"2§","inc":null,"nome":"sequestro e cárcere privado","obs":"(se resulta à vítima, em razão de maus-tratos ou da natureza da detenção, grave sofrimento físico ou moral)"},{"lei":"2848","art":149,"par":null,"inc":null,"nome":"redução a condição análoga à de escravo","obs":null},{"lei":"2848","art":149,"par":"A","inc":null,"nome":"tráfico de pessoas","obs":null},{"lei":"2848","art":151,"par":null,"inc":null,"nome":"violação de correspondência","obs":null},{"lei":"2848","art":154,"par":"A","inc":null,"nome":"invasão de dispositivo informático","obs":null},{"lei":"2848","art":155,"par":"1§","inc":null,"nome":"furto","obs":"(se o crime é praticado durante o repouso noturno)"},{"lei":"2848","art":155,"par":"2§","inc":null,"nome":"furto","obs":null},{"lei":"2848","art":155,"par":"3§","inc":null,"nome":"furto","obs":"(equipara-se à coisa móvel a energia elétrica ou qualquer outra que tenha valor econômico)"},{"lei":"2848","art":155,"par":"4§A","inc":null,"nome":"furto qualificado","obs":"(com emprego de explosivo ou de artefato análogo que cause perigo comum)"},{"lei":"2848","art":155,"par":"4§B","inc":null,"nome":"furto qualificado","obs":"(mediante fraude cometido por meio de dispositivo eletrônico ou informático)"},{"lei":"2848","art":155,"par":"5§","inc":null,"nome":"furto qualificado","obs":"(de veículo automotor que venha a ser transportado para outro Estado ou para o exterior)"},{"lei":"2848","art":155,"par":"6§","inc":null,"nome":"furto qualificado","obs":"(de semovente domesticável de produção, ainda que abatido ou dividido em partes no local da subtração)"},{"lei":"2848","art":155,"par":"7§","inc":null,"nome":"furto qualificado","obs":"(de substâncias explosivas ou de acessórios que, conjunta ou isoladamente, possibilitem sua fabricação, montagem ou emprego)"},{"lei":"2848","art":156,"par":null,"inc":null,"nome":"furto","obs":null},{"lei":"2848","art":157,"par":"1§","inc":null,"nome":"roubo","obs":"(quem, logo depois de subtraída a coisa, emprega violência contra pessoa ou grave ameaça, a fim de assegurar a impunidade do crime ou a detenção da coisa para si ou para terceiro)"},{"lei":"2848","art":157,"par":"2§","inc":"VI","nome":"roubo","obs":"(se a subtração for de substâncias explosivas ou de acessórios que, conjunta ou isoladamente, possibilitem sua fabricação, montagem ou emprego)"},{"lei":"2848","art":157,"par":"2§","inc":"VII","nome":"roubo","obs":"(se a violência ou grave ameaça é exercida com emprego de arma branca)"},{"lei":"2848","art":157,"par":"2§A","inc":"I","nome":"roubo","obs":"(se a violência ou ameaça é exercida com emprego de arma de fogo)"},{"lei":"2848","art":157,"par":"2§A","inc":"II","nome":"roubo","obs":"(se há destruição ou rompimento de obstáculo mediante o emprego de explosivo ou de artefato análogo que cause perigo comum)"},{"lei":"2848","art":157,"par":"2§B","inc":null,"nome":"roubo","obs":"(se a violência ou grave ameaça é exercida com emprego de arma de fogo de uso restrito ou proibido)"},{"lei":"2848","art":157,"par":"3§","inc":"I","nome":"roubo","obs":"(se da violência resulta lesão corporal grave)"},{"lei":"2848","art":157,"par":"3§","inc":"II","nome":"latrocínio","obs":null},{"lei":"2848","art":157,"par":"3§","inc":null,"nome":"roubo","obs":"(se da violência resulta lesão corporal grave ou morte)"},{"lei":"2848","art":158,"par":"1§","inc":null,"nome":"extorsão","obs":"(se o crime é cometido por duas ou mais pessoas, ou com emprego de arma)"},{"lei":"2848","art":158,"par":"3§","inc":null,"nome":"extorsão","obs":"(se o crime é cometido mediante a restrição da liberdade da vítima, e essa condição é necessária para a obtenção da vantagem econômica)"},{"lei":"2848","art":159,"par":null,"inc":null,"nome":"extorsão mediante sequestro","obs":null},{"lei":"2848","art":160,"par":null,"inc":null,"nome":"extorsão indireta","obs":null},{"lei":"2848","art":161,"par":null,"inc":null,"nome":"alteração de limites","obs":null},{"lei":"2848","art":163,"par":"PU","inc":null,"nome":"dano qualificado","obs":null},{"lei":"2848","art":164,"par":null,"inc":null,"nome":"introdução ou abandono de animais em propriedade alheia","obs":null},{"lei":"2848","art":168,"par":"A","inc":null,"nome":"apropriação indébita previdenciária","obs":null},{"lei":"2848","art":169,"par":null,"inc":null,"nome":"apropriação de coisa havida por erro, caso fortuito ou força da natureza","obs":null},{"lei":"2848","art":171,"par":"1§","inc":null,"nome":"estelionato","obs":null},{"lei":"2848","art":171,"par":"2§","inc":"I","nome":"estelionato","obs":null},{"lei":"2848","art":171,"par":"2§","inc":"II","nome":"estelionato","obs":"(alienação ou oneração fraudulenta de coisa própria)"},{"lei":"2848","art":171,"par":"2§","inc":"III","nome":"estelionato","obs":"(defraudação de penhor)"},{"lei":"2848","art":171,"par":"2§","inc":"IV","nome":"estelionato","obs":"(fraude na entrega de coisa)"},{"lei":"2848","art":171,"par":"2§","inc":"V","nome":"estelionato","obs":"(fraude para recebimento de indenização ou valor de seguro)"},{"lei":"2848","art":171,"par":"2§","inc":"VI","nome":"estelionato","obs":"(fraude no pagamento por meio de cheque)"},{"lei":"2848","art":171,"par":"2§A","inc":null,"nome":"fraude eletrônica","obs":null},{"lei":"2848","art":171,"par":"3§","inc":null,"nome":"estelionato","obs":"(se o crime é cometido em detrimento de entidade de direito público ou de instituto de economia popular, assistência social ou beneficência)"},{"lei":"2848","art":171,"par":"4§","inc":null,"nome":"estelionato","obs":"(contra idoso ou vulnerável)"},{"lei":"2848","art":171,"par":"A","inc":null,"nome":"fraude com a utilização de ativos virtuais, valores mobiliários ou ativos financeiros","obs":null},{"lei":"2848","art":172,"par":null,"inc":null,"nome":"duplicata simulada","obs":null},{"lei":"2848","art":173,"par":null,"inc":null,"nome":"abuso de incapazes","obs":null},{"lei":"2848","art":174,"par":null,"inc":null,"nome":"induzimento à especulação","obs":null},{"lei":"2848","art":175,"par":null,"inc":null,"nome":"fraude no comércio","obs":null},{"lei":"2848","art":176,"par":null,"inc":null,"nome":"outras fraudes","obs":null},{"lei":"2848","art":177,"par":null,"inc":null,"nome":"fraudes e abusos na fundação ou administração de sociedade por ações","obs":null},{"lei":"2848","art":179,"par":null,"inc":null,"nome":"fraude à execução","obs":null},{"lei":"2848","art":180,"par":"A","inc":null,"nome":"receptação de animal","obs":null},{"lei":"2848","art":180,"par":"6§","inc":null,"nome":"receptação","obs":"(tratando-se de bens do patrimônio da União, de Estado, do Distrito Federal, de Município ou de autarquia, fundação pública, empresa pública, sociedade de economia mista ou empresa concessionária de serviços públicos)"},{"lei":"2848","art":184,"par":"2§","inc":null,"nome":"violação de direito autoral","obs":"(quem, com o intuito de lucro direto ou indireto, distribui, vende, expõe à venda, aluga, introduz no País, adquire, oculta, tem em depósito, original ou cópia de obra intelectual ou fonograma reproduzido com violação do direito de autor)"},{"lei":"2848","art":197,"par":null,"inc":null,"nome":"atentado contra a liberdade de trabalho","obs":null},{"lei":"2848","art":203,"par":null,"inc":null,"nome":"frustração de direito assegurado por lei trabalhista","obs":null},{"lei":"2848","art":208,"par":null,"inc":null,"nome":"ultraje a culto e impedimento ou perturbação de ato a ele relativo","obs":null},{"lei":"2848","art":209,"par":null,"inc":null,"nome":"impedimento ou perturbação de cerimônia funerária","obs":null},{"lei":"2848","art":210,"par":null,"inc":null,"nome":"violação de sepultura","obs":null},{"lei":"2848","art":211,"par":null,"inc":null,"nome":"destruição, subtração ou ocultação de cadáver","obs":null},{"lei":"2848","art":212,"par":null,"inc":null,"nome":"vilipêndio a cadáver","obs":null},{"lei":"2848","art":213,"par":"2§","inc":null,"nome":"estupro","obs":"(se da conduta resulta em morte)"},{"lei":"2848","art":215,"par":"A","inc":null,"nome":"importunação sexual","obs":null},{"lei":"2848","art":216,"par":"A","inc":null,"nome":"assédio sexual","obs":null},{"lei":"2848","art":216,"par":"B","inc":null,"nome":"registro não autorizado da intimidade sexual","obs":null},{"lei":"2848","art":218,"par":null,"inc":null,"nome":"corrupção de menores","obs":null},{"lei":"2848","art":218,"par":"A","inc":null,"nome":"satisfação de lascívia mediante presença de criança ou adolescente","obs":null},{"lei":"2848","art":218,"par":"B","inc":null,"nome":"favorecimento da prostituição ou de outra forma de exploração sexual de criança ou adolescente ou de vulnerável","obs":null},{"lei":"2848","art":218,"par":"C","inc":null,"nome":"divulgação de cena de estupro ou de cena de estupro de vulnerável, de cena de sexo ou de pornografia","obs":null},{"lei":"2848","art":227,"par":null,"inc":null,"nome":"mediação para servir a lascívia de outrem","obs":null},{"lei":"2848","art":228,"par":null,"inc":null,"nome":"favorecimento da prostituição ou outra forma de exploração sexual","obs":null},{"lei":"2848","art":229,"par":null,"inc":null,"nome":"casa de prostituição","obs":null},{"lei":"2848","art":230,"par":null,"inc":null,"nome":"rufianismo","obs":null},{"lei":"2848","art":233,"par":null,"inc":null,"nome":"ato obsceno","obs":null},{"lei":"2848","art":234,"par":null,"inc":null,"nome":"escrito ou objeto obsceno","obs":null},{"lei":"2848","art":235,"par":null,"inc":null,"nome":"bigamia","obs":null},{"lei":"2848","art":237,"par":null,"inc":null,"nome":"conhecimento prévio de impedimento","obs":null},{"lei":"2848","art":241,"par":null,"inc":null,"nome":"registro de nascimento inexistente","obs":null},{"lei":"2848","art":242,"par":null,"inc":null,"nome":"parto suposto. Supressão ou alteração de direito inerente ao estado civil de recém-nascido","obs":null},{"lei":"2848","art":245,"par":null,"inc":null,"nome":"entrega de filho menor a pessoa inidônea","obs":null},{"lei":"2848","art":246,"par":null,"inc":null,"nome":"abandono intelectual","obs":null},{"lei":"2848","art":247,"par":null,"inc":null,"nome":"abandono moral","obs":null},{"lei":"2848","art":248,"par":null,"inc":null,"nome":"induzimento a fuga, entrega arbitrária ou sonegação de incapazes","obs":null},{"lei":"2848","art":249,"par":null,"inc":null,"nome":"subtração de incapazes","obs":null},{"lei":"2848","art":250,"par":"1§","inc":null,"nome":"incêndio","obs":"(se o crime é cometido com intuito de obter vantagem pecuniária em proveito próprio ou alheio, ou se o incêndio é em casa habitada ou destinada a habitação, edifício público, embarcação, estação ferroviária, aeroporto, estaleiro, fábrica, depósito, lavoura, pastagem, mata ou floresta)"},{"lei":"2848","art":251,"par":null,"inc":null,"nome":"explosão","obs":null},{"lei":"2848","art":252,"par":null,"inc":null,"nome":"uso de gás tóxico ou asfixiante","obs":null},{"lei":"2848","art":253,"par":null,"inc":null,"nome":"fabrico, fornecimento, aquisição, posse ou transporte de explosivos ou gás tóxico, ou asfixiante","obs":null},{"lei":"2848","art":254,"par":null,"inc":null,"nome":"inundação","obs":null},{"lei":"2848","art":256,"par":null,"inc":null,"nome":"desabamento ou desmoronamento","obs":null},{"lei":"2848","art":260,"par":null,"inc":null,"nome":"perigo de desastre ferroviário","obs":null},{"lei":"2848","art":261,"par":null,"inc":null,"nome":"atentado contra a segurança de transporte marítimo, fluvial ou aéreo","obs":null},{"lei":"2848","art":262,"par":null,"inc":null,"nome":"atentado contra a segurança de outro meio de transporte","obs":null},{"lei":"2848","art":265,"par":null,"inc":null,"nome":"atentado contra a segurança de serviço de utilidade pública","obs":null},{"lei":"2848","art":266,"par":null,"inc":null,"nome":"interrupção ou perturbação de serviço telegráfico, telefônico, informático, telemático ou de informação de utilidade pública","obs":null},{"lei":"2848","art":267,"par":null,"inc":null,"nome":"epidemia","obs":null},{"lei":"2848","art":268,"par":null,"inc":null,"nome":"infração de medida sanitária preventiva","obs":null},{"lei":"2848","art":269,"par":null,"inc":null,"nome":"omissão de notificação de doença","obs":null},{"lei":"2848","art":270,"par":null,"inc":null,"nome":"envenenamento de água potável ou de substância alimentícia ou medicinal","obs":null},{"lei":"2848","art":272,"par":null,"inc":null,"nome":"falsificação, corrupção, adulteração ou alteração de substância ou produtos alimentícios","obs":null},{"lei":"2848","art":273,"par":null,"inc":null,"nome":"falsificação, corrupção, adulteração ou alteração de produto destinado a fins terapêuticos ou medicinais","obs":null},{"lei":"2848","art":278,"par":null,"inc":null,"nome":"outras substâncias nocivas à saúde pública","obs":null},{"lei":"2848","art":280,"par":null,"inc":null,"nome":"medicamento em desacordo com receita médica","obs":null},{"lei":"2848","art":282,"par":null,"inc":null,"nome":"exercício ilegal da medicina, arte dentária ou farmacêutica","obs":null},{"lei":"2848","art":283,"par":null,"inc":null,"nome":"charlatanismo","obs":null},{"lei":"2848","art":284,"par":null,"inc":null,"nome":"curandeirismo","obs":null},{"lei":"2848","art":286,"par":null,"inc":null,"nome":"incitação ao crime","obs":null},{"lei":"2848","art":287,"par":null,"inc":null,"nome":"apologia de crime ou criminoso","obs":null},{"lei":"2848","art":288,"par":"PU","inc":null,"nome":"associação criminosa","obs":"(se a associação é armada ou se houver a participação de criança ou adolescente)"},{"lei":"2848","art":288,"par":"A","inc":null,"nome":"constituição de milícia privada","obs":null},{"lei":"2848","art":290,"par":null,"inc":null,"nome":"crimes assimilados ao de moeda falsa","obs":null},{"lei":"2848","art":291,"par":null,"inc":null,"nome":"petrechos para falsificação de moeda","obs":null},{"lei":"2848","art":293,"par":null,"inc":null,"nome":"falsificação de papéis públicos","obs":null},{"lei":"2848","art":294,"par":null,"inc":null,"nome":"petrechos de falsificação","obs":null},{"lei":"2848","art":296,"par":null,"inc":null,"nome":"falsificação do selo ou sinal público","obs":null},{"lei":"2848","art":300,"par":null,"inc":null,"nome":"falso reconhecimento de firma ou letra","obs":null},{"lei":"2848","art":301,"par":null,"inc":null,"nome":"certidão ou atestado ideologicamente falso","obs":null},{"lei":"2848","art":302,"par":null,"inc":null,"nome":"falsidade de atestado médico","obs":null},{"lei":"2848","art":305,"par":null,"inc":null,"nome":"supressão de documento","obs":null},{"lei":"2848","art":306,"par":null,"inc":null,"nome":"falsificação do sinal empregado no contraste de metal precioso ou na fiscalização alfandegária, ou para outros fins","obs":null},{"lei":"2848","art":308,"par":null,"inc":null,"nome":"falsa identidade","obs":null},{"lei":"2848","art":309,"par":null,"inc":null,"nome":"fraude de lei sobre estrangeiro","obs":null},{"lei":"2848","art":310,"par":null,"inc":null,"nome":"falsidade em prejuízo da nacionalização de sociedade","obs":null},{"lei":"2848","art":311,"par":null,"inc":null,"nome":"adulteração de sinal identificador de veículo automotor","obs":null},{"lei":"2848","art":311,"par":"A","inc":null,"nome":"fraudes em certames de interesse público","obs":null},{"lei":"2848","art":312,"par":null,"inc":null,"nome":"peculato","obs":null},{"lei":"2848","art":312,"par":"2§","inc":null,"nome":"peculato culposo","obs":null},{"lei":"2848","art":313,"par":null,"inc":null,"nome":"peculato mediante erro de outrem","obs":null},{"lei":"2848","art":313,"par":"A","inc":null,"nome":"inserção de dados falsos em sistema de informações","obs":null},{"lei":"2848","art":313,"par":"B","inc":null,"nome":"modificação ou alteração não autorizada de sistema de informações","obs":null},{"lei":"2848","art":314,"par":null,"inc":null,"nome":"extravio, sonegação ou inutilização de livro ou documento","obs":null},{"lei":"2848","art":315,"par":null,"inc":null,"nome":"emprego irregular de verbas ou rendas públicas","obs":null},{"lei":"2848","art":316,"par":null,"inc":null,"nome":"concussão","obs":null},{"lei":"2848","art":316,"par":"1§","inc":null,"nome":"excesso de exação","obs":null},{"lei":"2848","art":317,"par":null,"inc":null,"nome":"corrupção passiva","obs":null},{"lei":"2848","art":318,"par":null,"inc":null,"nome":"facilitação de contrabando ou descaminho","obs":null},{"lei":"2848","art":319,"par":null,"inc":null,"nome":"prevaricação","obs":null},{"lei":"2848","art":319,"par":"A","inc":null,"nome":"prevaricação","obs":"(deixar o diretor de penitenciária e/ou agente público de cumprir seu dever de vedar ao preso o acesso a aparelho telefônico, de rádio ou similar)"},{"lei":"2848","art":320,"par":null,"inc":null,"nome":"condescendência criminosa","obs":null},{"lei":"2848","art":321,"par":null,"inc":null,"nome":"advocacia administrativa","obs":null},{"lei":"2848","art":322,"par":null,"inc":null,"nome":"violência arbitrária","obs":null},{"lei":"2848","art":323,"par":null,"inc":null,"nome":"abandono de função","obs":null},{"lei":"2848","art":324,"par":null,"inc":null,"nome":"exercício funcional ilegalmente antecipado ou prolongado","obs":null},{"lei":"2848","art":325,"par":null,"inc":null,"nome":"violação de sigilo funcional","obs":null},{"lei":"2848","art":326,"par":null,"inc":null,"nome":"violação do sigilo de proposta de concorrência","obs":null},{"lei":"2848","art":328,"par":null,"inc":null,"nome":"usurpação de função pública","obs":null},{"lei":"2848","art":329,"par":"1§","inc":null,"nome":"resistência","obs":"(se o ato, em razão da resistência, não se executa)"},{"lei":"2848","art":332,"par":null,"inc":null,"nome":"tráfico de influência","obs":null},{"lei":"2848","art":334,"par":null,"inc":null,"nome":"descaminho","obs":null},{"lei":"2848","art":334,"par":"A","inc":null,"nome":"contrabando","obs":null},{"lei":"2848","art":335,"par":null,"inc":null,"nome":"impedimento, perturbação ou fraude de concorrência","obs":null},{"lei":"2848","art":336,"par":null,"inc":null,"nome":"inutilização de edital ou de sinal","obs":null},{"lei":"2848","art":337,"par":null,"inc":null,"nome":"subtração ou inutilização de livro ou documento","obs":null},{"lei":"2848","art":337,"par":"A","inc":null,"nome":"sonegação de contribuição previdenciária","obs":null},{"lei":"2848","art":338,"par":null,"inc":null,"nome":"reingresso de estrangeiro expulso","obs":null},{"lei":"2848","art":339,"par":null,"inc":null,"nome":"denunciação caluniosa","obs":null},{"lei":"2848","art":340,"par":null,"inc":null,"nome":"comunicação falsa de crime ou de contravenção","obs":null},{"lei":"2848","art":341,"par":null,"inc":null,"nome":"autoacusação falsa","obs":null},{"lei":"2848","art":342,"par":null,"inc":null,"nome":"falso testemunho ou falsa perícia","obs":null},{"lei":"2848","art":343,"par":null,"inc":null,"nome":"corrupção ativa de testemunha ou perito","obs":null},{"lei":"2848","art":344,"par":null,"inc":null,"nome":"coação no curso do processo","obs":null},{"lei":"2848","art":346,"par":null,"inc":null,"nome":"subtração, supressão ou dano a coisa própria em poder de terceiro","obs":null},{"lei":"2848","art":347,"par":null,"inc":null,"nome":"fraude processual","obs":null},{"lei":"2848","art":348,"par":null,"inc":null,"nome":"favorecimento pessoal","obs":null},{"lei":"2848","art":349,"par":null,"inc":null,"nome":"favorecimento real","obs":null},{"lei":"2848","art":349,"par":"A","inc":null,"nome":"favorecimento real","obs":"(ingressar, promover, intermediar, auxiliar ou facilitar a entrada de aparelho telefônico de comunicação móvel, de rádio ou similar, sem autorização legal, em estabelecimento prisional)"},{"lei":"2848","art":351,"par":null,"inc":null,"nome":"fuga de pessoa presa ou submetida a medida de segurança","obs":null},{"lei":"2848","art":352,"par":null,"inc":null,"nome":"evasão mediante violência contra a pessoa","obs":null},{"lei":"2848","art":353,"par":null,"inc":null,"nome":"arrebatamento de preso","obs":null},{"lei":"2848","art":354,"par":null,"inc":null,"nome":"motim de presos","obs":null},{"lei":"2848","art":355,"par":null,"inc":null,"nome":"patrocínio infiel","obs":null},{"lei":"2848","art":356,"par":null,"inc":null,"nome":"sonegação de papel ou objeto de valor probatório","obs":null},{"lei":"2848","art":357,"par":null,"inc":null,"nome":"exploração de prestígio","obs":null},{"lei":"2848","art":358,"par":null,"inc":null,"nome":"violência ou fraude em arrematação judicial","obs":null},{"lei":"2848","art":359,"par":null,"inc":null,"nome":"desobediência a decisão judicial sobre perda ou suspensão de direito","obs":null},{"lei":"11343","art":28,"par":"1§","inc":null,"nome":"porte de entorpecente","obs":"(semear, cultivar ou colher, para seu consumo pessoal, plantas destinadas à preparação de pequena quantidade de substância ou produto capaz de causar dependência física ou psíquica)"},{"lei":"11343","art":33,"par":"1§","inc":"I","nome":"tráfico de entorpecente","obs":null},{"lei":"11343","art":33,"par":"1§","inc":"II","nome":"tráfico de entorpecente","obs":"(semear, cultivar ou fazer a colheita de plantas que se constituam em matéria-prima para a preparação de drogas)"},{"lei":"11343","art":33,"par":"1§","inc":"III","nome":"tráfico de entorpecente","obs":"(utilizar local ou bem de qualquer natureza de que tem a propriedade, posse, administração, guarda ou vigilância, ou consentir que outrem dele se utilize, para o tráfico ilícito de drogas)"},{"lei":"11343","art":33,"par":"2§","inc":null,"nome":"tráfico de entorpecente","obs":"(induzir, instigar ou auxiliar alguém ao uso indevido de droga)"},{"lei":"11343","art":33,"par":"3§","inc":null,"nome":"tráfico de entorpecente","obs":"(oferecer droga, eventualmente e sem objetivo de lucro, a pessoa de seu relacionamento, para juntos a consumirem)"},{"lei":"11343","art":33,"par":"4§","inc":null,"nome":"tráfico de entorpecente","obs":null},{"lei":"11343","art":37,"par":null,"inc":null,"nome":"colaboração com o tráfico","obs":"(colaborar, como informante, com grupo, organização ou associação destinados à prática de tráfico)"},{"lei":"11343","art":38,"par":null,"inc":null,"nome":"prescrição culposa de drogas","obs":"(prescrever ou ministrar, culposamente, drogas, sem que delas necessite o paciente, ou fazê-lo em doses excessivas ou em desacordo com determinação legal ou regulamentar)"},{"lei":"11343","art":39,"par":null,"inc":null,"nome":"condução de embarcação ou aeronave após consumo de drogas","obs":"(conduzir embarcação ou aeronave após o consumo de drogas, expondo a dano potencial a incolumidade de outrem)"},{"lei":"9503","art":302,"par":"3§","inc":null,"nome":"praticar homicídio culposo na direção de veículo automotor","obs":"(se o agente conduz veículo automotor sob a influência de álcool ou de qualquer outra substância psicoativa que determine dependência)"},{"lei":"9503","art":303,"par":"1§","inc":null,"nome":"praticar lesão corporal culposa na direção de veículo automotor","obs":null},{"lei":"9503","art":303,"par":"2§","inc":null,"nome":"praticar lesão corporal culposa na direção de veículo automotor","obs":"(se o agente conduz veículo automotor com capacidade psicomotora alterada em razão da influência de álcool ou de outra substância psicoativa que determine dependência, e se do crime resultar lesão corporal de natureza grave ou gravíssima)"},{"lei":"9503","art":308,"par":null,"inc":null,"nome":"participar, na direção de veículo automotor, em via pública, de corrida, disputa ou competição automobilística não autorizada pela autoridade competente, gerando situação de risco à incolumidade pública ou privada","obs":null},{"lei":"9503","art":312,"par":null,"inc":null,"nome":"inovar artificiosamente, em caso de acidente automobilístico com vítima, o estado de lugar, de coisa ou de pessoa, a fim de induzir a erro o agente policial, o perito, ou juiz","obs":null},{"lei":"10826","art":13,"par":null,"inc":null,"nome":"omissão de cautela","obs":"(deixar de observar as cautelas necessárias para impedir que menor de 18 (dezoito) anos ou pessoa portadora de deficiência mental se apodere de arma de fogo que esteja sob sua posse ou que seja de sua propriedade)"},{"lei":"10826","art":16,"par":"2§","inc":null,"nome":"posse ou porte ilegal de arma de fogo de uso proibido","obs":null},{"lei":"10826","art":17,"par":null,"inc":null,"nome":"comércio ilegal de arma de fogo","obs":"(adquirir, alugar, receber, transportar, conduzir, ocultar, ter em depósito, desmontar, montar, remontar, adulterar, vender, expor à venda, ou de qualquer forma utilizar, em proveito próprio ou alheio, no exercício de atividade comercial ou industrial, arma de fogo, acessório ou munição, sem autorização ou em desacordo com determinação legal ou regulamentar)"},{"lei":"10826","art":18,"par":null,"inc":null,"nome":"tráfico internacional de arma de fogo","obs":"(importar, exportar, favorecer a entrada ou saída do território nacional, a qualquer título, de arma de fogo, acessório ou munição, sem autorização da autoridade competente)"},{"lei":"3688","art":24,"par":null,"inc":null,"nome":"fabricar, ceder ou vender gazua ou instrumento empregado usualmente na prática de crime de furto","obs":null},{"lei":"3688","art":47,"par":null,"inc":null,"nome":"exercer profissão ou atividade econômica ou anunciar que a exerce, sem preencher as condições a que por lei está subordinado o seu exercício","obs":null},{"lei":"3688","art":59,"par":null,"inc":null,"nome":"entregar-se alguém habitualmente à ociosidade, sendo válido para o trabalho, sem ter renda que lhe assegure meios bastantes de subsistência","obs":null},{"lei":"3688","art":62,"par":null,"inc":null,"nome":"apresentar-se publicamente em estado de embriaguez, de modo que cause escândalo ou ponha em perigo a segurança própria ou alheia","obs":null},{"lei":"3688","art":68,"par":null,"inc":null,"nome":"recusar à autoridade, quando por esta justificadamente solicitados ou exigidos, dados ou indicações concernentes à própria identidade, estado, profissão, domicílio e residência","obs":null},{"lei":"9605","art":29,"par":null,"inc":null,"nome":"matar, perseguir, caçar, apanhar, utilizar espécimes da fauna silvestre, nativos ou em rota migratória, sem a devida permissão, licença ou autorização da autoridade competente","obs":null},{"lei":"9605","art":32,"par":null,"inc":null,"nome":"maus-tratos","obs":"(praticar ato de abuso, maus-tratos, ferir ou mutilar animais silvestres, domésticos ou domesticados, nativos ou exóticos)"},{"lei":"9605","art":32,"par":"1§A","inc":null,"nome":"maus-tratos","obs":"(quando se tratar de cão ou gato)"},{"lei":"9605","art":38,"par":null,"inc":null,"nome":"destruir ou danificar floresta considerada de preservação permanente, mesmo que em formação, ou utilizá-la com infringência das normas de proteção","obs":null},{"lei":"9605","art":39,"par":null,"inc":null,"nome":"cortar árvores em floresta considerada de preservação permanente, sem permissão da autoridade competente","obs":null},{"lei":"9605","art":54,"par":null,"inc":null,"nome":"poluição","obs":"(causar poluição de qualquer natureza em níveis tais que resultem ou possam resultar em danos à saúde humana, ou que provoquem a mortandade de animais ou a destruição significativa da flora)"},{"lei":"8069","art":240,"par":null,"inc":null,"nome":"produção de cena de sexo explícito ou pornográfica envolvendo criança ou adolescente","obs":null},{"lei":"8069","art":241,"par":null,"inc":null,"nome":"venda ou exposição de fotografia ou vídeo com cena de sexo explícito ou pornográfica envolvendo criança ou adolescente","obs":null},{"lei":"8069","art":241,"par":"A","inc":null,"nome":"divulgação de cena de sexo explícito ou pornográfica envolvendo criança ou adolescente","obs":null},{"lei":"8069","art":241,"par":"B","inc":null,"nome":"posse ou armazenamento de cena de sexo explícito ou pornográfica envolvendo criança ou adolescente","obs":null},{"lei":"8069","art":241,"par":"D","inc":null,"nome":"aliciamento de criança","obs":null},{"lei":"8069","art":243,"par":null,"inc":null,"nome":"fornecimento de produto que cause dependência a criança ou adolescente","obs":null},{"lei":"12850","art":2,"par":null,"inc":null,"nome":"organização criminosa","obs":"(promover, constituir, financiar ou integrar, pessoalmente ou por interposta pessoa, organização criminosa)"},{"lei":"9455","art":1,"par":null,"inc":null,"nome":"tortura","obs":null},{"lei":"7716","art":20,"par":null,"inc":null,"nome":"racismo","obs":"(praticar, induzir ou incitar a discriminação ou preconceito de raça, cor, etnia, religião ou procedência nacional)"},{"lei":"8137","art":1,"par":null,"inc":null,"nome":"crime contra a ordem tributária","obs":null},{"lei":"9613","art":1,"par":null,"inc":null,"nome":"lavagem de dinheiro","obs":"(ocultar ou dissimular a natureza, origem, localização, disposição, movimentação ou propriedade de bens, direitos ou valores provenientes, direta ou indiretamente, de infração penal)"},{"lei":"10741","art":99,"par":null,"inc":null,"nome":"maus-tratos a pessoa idosa","obs":null},{"lei":"7716","art":2,"par":"A","inc":null,"nome":"injúria racial","obs":"(injuriar alguém, ofendendo-lhe a dignidade ou o decoro, em razão de raça, cor, etnia ou procedência nacional)"},{"lei":"13869","art":9,"par":null,"inc":null,"nome":"abuso de autoridade","obs":null},{"lei":"13869","art":10,"par":null,"inc":null,"nome":"abuso de autoridade","obs":null},{"lei":"13869","art":12,"par":null,"inc":null,"nome":"abuso de autoridade","obs":null},{"lei":"13869","art":13,"par":null,"inc":null,"nome":"abuso de autoridade","obs":null},{"lei":"13869","art":15,"par":null,"inc":null,"nome":"abuso de autoridade","obs":null},{"lei":"13869","art":22,"par":null,"inc":null,"nome":"abuso de autoridade","obs":null},{"lei":"13869","art":25,"par":null,"inc":null,"nome":"abuso de autoridade","obs":null},{"lei":"13869","art":27,"par":null,"inc":null,"nome":"abuso de autoridade","obs":null},{"lei":"13869","art":28,"par":null,"inc":null,"nome":"abuso de autoridade","obs":null},{"lei":"13869","art":30,"par":null,"inc":null,"nome":"abuso de autoridade","obs":null},{"lei":"13869","art":33,"par":null,"inc":null,"nome":"abuso de autoridade","obs":null},{"lei":"13869","art":38,"par":null,"inc":null,"nome":"abuso de autoridade","obs":null}];
/* Rascunho gerado a partir do Código Penal, ainda NÃO validado pela equipe: sempre gera alerta. */
const CRIMES_RASC = [];

const semAcento = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();

// Índice pré-computado de CRIMES por "lei|art" (evita varredura linear a cada consulta)
const CRIMES_IDX = new Map();
for (const l of CRIMES) {
  if (typeof l.nome === "string") l.nome = l.nome.replace(/\u00a0/g, " ").trim();
  const k = `${l.lei}|${l.art}`;
  if (!CRIMES_IDX.has(k)) CRIMES_IDX.set(k, []);
  CRIMES_IDX.get(k).push(l);
}

// ---------- crimes ----------
const EXTRAS = {
  "2848|147|1§": ["ameaça", "(se o crime é cometido contra a mulher por razões da condição do sexo feminino)"],
  "2848|150|1§": ["violação de domicílio", "(se o crime é cometido durante a noite, ou em lugar ermo, ou com o emprego de violência ou de arma, ou por duas ou mais pessoas)"],
  "3688|21|2§": ["praticar vias de fato contra alguém", "(se a contravenção é praticada contra a mulher por razões da condição do sexo feminino)"],
  "2848|217|A": ["estupro de vulnerável", null],
  "8069|241|B": ["Adquirir, possuir, armazenar ou solicitar, por qualquer meio, fotografia, vídeo ou outra forma de registro que contenha violência sexual contra criança ou adolescente", null],
  "2848|129|12§": ["lesão corporal", "(se a lesão for praticada contra autoridade ou agente da Constituição Federal, integrantes do sistema prisional e da Força Nacional de Segurança Pública, no exercício da função ou em decorrência dela, ou contra seu cônjuge, companheiro ou parente consanguíneo até terceiro grau)"],
};
const NAO_CRIME = new Set(["2848|366", "2848|29", "2848|61", "2848|69", "2848|14", "2848|70", "2848|71", "11343|40"]); // agravante, concurso, tentativa, continuidade, aumento de pena do tráfico
const SEM_EXPLICACAO = new Set(["2848|129|9§"]);
const VDFM = "violência doméstica e familiar contra a mulher";

function leiDaFita(txt) {
  const t = semAcento(txt);
  if (t.includes("TRANSITO")) return "9503";
  if (t.includes("CONTRAVEN")) return "3688";
  if (t.includes("CODIGO PENAL") || /\bCPB?\b/.test(t)) return "2848";
  const m = t.match(/\bL(?:EI)?\.?\s*(?:N[ºO°.]*\s*)?(\d{1,2}\.?\d{3})\b/);
  return m ? m[1].replace(".", "") : null;
}
function interpretarRef(txt) {
  const u = semAcento(txt);
  const r = { lei: leiDaFita(txt), art: null, letra: null, par: null, inc: null };
  let m = u.match(/ART\.?\s*0*(\d+)-?([A-Z])?\b/);
  if (m) { r.art = parseInt(m[1], 10); if (m[2]) { r.letra = m[2]; r.par = m[2]; } }
  m = u.match(/PAR\.?\s*0*(\d+)-?([A-Z])?\b/);
  if (m) {
    const pStr = `${parseInt(m[1], 10)}§${m[2] || ""}`;
    r.par = r.letra ? `${r.letra}|${pStr}` : pStr;
  } else if (/PAR\.?\s*(UNICO|UN\.?)\b/.test(u)) {
    r.par = r.letra ? `${r.letra}|PU` : "PU";
  }
  m = u.match(/INC\.?\s*([IVXL]+)\b/);
  if (m) r.inc = m[1];
  return r;
}
const interno = (e) => (e ? e.trim().replace(/^\(+|\)+$/g, "").trim() : null);
const parenteses = (e) => (e ? `(${e})` : null);
const nulo = (x) => (x === undefined || x === "" ? null : x);

const NOMES_LEI = { "2848": "do CP", "3688": "da LCP", "9503": "do CTB", "11343": "da Lei 11.343/06 (drogas)", "10826": "do Estatuto do Desarmamento", "8069": "do ECA", "9605": "da Lei 9.605/98 (ambiental)", "11340": "da Lei Maria da Penha", "12850": "da Lei 12.850/13 (org. criminosa)", "10741": "do Estatuto do Idoso", "9455": "da Lei 9.455/97 (tortura)", "7716": "da Lei 7.716/89 (racismo)", "9613": "da Lei 9.613/98 (lavagem)", "13869": "da Lei 13.869/19 (abuso de autoridade)" };
const nomeLei = (lei) => NOMES_LEI[lei] || `da Lei ${lei.replace(/(\d)(\d{3})$/, "$1.$2")}`;
function rotuloArt(art, par, incs) {
  let s = `Art. ${art}`;
  if (par === "PU") s += ", parágrafo único";
  else if (/^[A-Z]$/.test(par || "")) s += `-${par}`;
  else if (par) { const m = par.match(/^(\d+)§([A-Z]?)$/); s += m ? `, § ${m[1]}º${m[2] ? "-" + m[2] : ""}` : ` ${par}`; }
  if (incs.length) s += ", " + incs.join(" e ");
  return s;
}
const SEMPRE_EXPLICA = new Set(["2848|136"]);
function buscar(lei, art, par, incs, alertas) {
  // Se o artigo tem letra + parágrafo (ex.: Art. 217-A, § 1º -> par="A|1§"), preserva a letra do artigo
  let letraArt = null;
  if (typeof par === "string" && par.includes("|")) {
    const [la] = par.split("|");
    letraArt = la;
  }
  const validas = CRIMES_IDX.get(`${lei}|${art}`) || [];
  const linhas = CRIMES_RASC.length
    ? validas.concat(CRIMES_RASC.filter((l) => l.lei === lei && l.art === art && !validas.some((v) => nulo(v.par) === nulo(l.par) && nulo(v.inc) === nulo(l.inc))))
    : validas;
  const usouRasc = [];
  if (lei === "11340") {
    let exp = null;
    for (const l of linhas) {
      const lp = nulo(l.par);
      if (lp && (lp === par || (letraArt && lp === letraArt)) && l.obs) { exp = parenteses(interno(l.obs)); break; }
    }
    return [VDFM, exp];
  }
  const kx = `${lei}|${art}|${par}`;
  if (EXTRAS[kx]) return EXTRAS[kx];
  if (letraArt) {
    const kxLetra = `${lei}|${art}|${letraArt}`;
    if (EXTRAS[kxLetra]) return EXTRAS[kxLetra];
    const rowLetra = linhas.find((l) => nulo(l.par) === letraArt && l.nome && !String(l.nome).startsWith("("));
    if (rowLetra) return [rowLetra.nome, rowLetra.obs ? parenteses(interno(rowLetra.obs)) : null];
    par = letraArt;
  }
  if (art === null) { alertas.push(`Referência sem artigo (lei ${lei}).`); return [null, null]; }
  const baseRow = linhas.find((l) => nulo(l.par) === null && nulo(l.inc) === null);
  let nome = baseRow ? baseRow.nome : null;
  let exp = null;
  if (par || incs.length) {
    let achadas = linhas.filter((l) => nulo(l.par) === par && (incs.length ? incs.includes(l.inc) : nulo(l.inc) === null));
    if (!achadas.length && par) achadas = incs.length ? linhas.filter((l) => nulo(l.par) === null && incs.includes(l.inc)) : [];
    // inciso citado sem o parágrafo ("ART.16/INC.IV"): se o inciso só existe dentro de um parágrafo, usa esse
    if (!achadas.length && !par && incs.length) {
      const cands = linhas.filter((l) => nulo(l.par) !== null && incs.includes(l.inc));
      if (cands.length && new Set(cands.map((l) => nulo(l.par))).size === 1) achadas = cands;
    }
    const mesmoPar = !achadas.length && par && !incs.length ? linhas.filter((l) => nulo(l.par) === par && l.nome && !String(l.nome).startsWith("(")) : [];
    if (mesmoPar.length) { nome = mesmoPar[0].nome; if (mesmoPar[0].rasc) usouRasc.push(mesmoPar[0]); achadas = null; }
    if (achadas === null) { /* parágrafo com incisos, citado sem inciso: só o nome, sem explicação */ }
    else
    if (achadas.length) {
      const partes = [];
      for (const l of achadas) {
        if (l.rasc) usouRasc.push(l);
        const txt = l.obs || (String(l.nome).startsWith("(") ? l.nome : null);
        if (txt) partes.push(interno(txt));
        if (l.nome && !String(l.nome).startsWith("(") && (nulo(l.par) !== null || nulo(l.inc) !== null)) nome = l.nome;
      }
      if (partes.length && !SEM_EXPLICACAO.has(kx)) exp = "(" + partes.join(" e ") + ")";
    } else {
      alertas.push(`Art. ${art} da lei ${lei} com ${par || ""} ${incs.join("/")}: sem descrição na planilha; usei o artigo base.`);
    }
  }
  if (lei === "11343" && art === 33 && !(par || incs.length)) exp = null;
  if (SEMPRE_EXPLICA.has(`${lei}|${art}`) && !exp && baseRow && baseRow.obs) exp = baseRow.obs.trim().startsWith("(") ? baseRow.obs.trim() : `(${baseRow.obs.trim()})`;
  if (!usouRasc.length && !(par || incs.length) && baseRow && baseRow.rasc) usouRasc.push(baseRow);
  if (nome === null) alertas.push(`Art. ${art} da lei ${lei} não está na planilha de crimes.`);
  else if (usouRasc.length) alertas.push(`${rotuloArt(art, par, incs)} ${nomeLei(lei)}: nome/explicação gerados automaticamente a partir da lei (ainda não validados): confira "${nome}${exp ? " " + exp : ""}".`);
  return [nome, exp];
}
function descrever(refs, alertas) {
  const grupos = new Map();
  for (const txt of refs) {
    const r = interpretarRef(txt);
    if (r.lei === null) { alertas.push(`Lei não reconhecida em '${txt.trim()}'.`); continue; }
    // fita com "art. 129 da Lei 3.688" (LCP não tem art. 129): é lesão corporal do Código Penal
    if (r.lei === "3688" && r.art === 129) r.lei = "2848";
    else if (r.lei === "3688" && r.art > 72) { alertas.push(`Art. ${r.art} da LCP não existe (ela vai até o art. 72): usei o Código Penal, confira.`); r.lei = "2848"; }
    if (NAO_CRIME.has(`${r.lei}|${r.art}`)) {
      continue;
    }
    const k = `${r.lei}|${r.art}|${r.par}`;
    if (!grupos.has(k)) grupos.set(k, { lei: r.lei, art: r.art, par: r.par, incs: [] });
    grupos.get(k).incs.push(r.inc);
  }
  const saida = [];
  for (const g of grupos.values()) {
    const [nome, exp] = buscar(g.lei, g.art, g.par, g.incs.filter(Boolean), alertas);
    if (nome && !saida.some(([n, e]) => n === nome && e === exp)) saida.push([nome, exp]);
  }
  const partes = saida.map(([n, e]) => (e ? `${n} ${e}` : n));
  if (!partes.length) return null;
  // tentativa (art. 14, II do CP): "tentativa de" antes do crime
  const tentativa = refs.some((txt) => { const r = interpretarRef(txt); return r.lei === "2848" && r.art === 14 && (!r.inc || r.inc === "II"); })
    || refs.some((txt) => /C\.?\s*[\/.]?\s*C\.?\s*(?:ART\.?\s*)?0*14\b/i.test(txt));
  if (tentativa) {
    partes[0] = "tentativa de " + partes[0];
    if (partes.length > 1) alertas.push(`Tentativa (art. 14, II) aplicada em "${partes[0].replace(/^tentativa de /, "")}": confira se é esse o crime tentado.`);
  }
  if (partes.length === 1) return partes[0];
  return partes.slice(0, -1).join(", ") + " e " + partes[partes.length - 1];
}
const artigoPor = (orgao) => { const w = orgao.split(" "), p = /^(\d+[ºª°]|[IVX]{1,4})$/.test(w[0]) ? w[1] : w[0]; /* "I Plantão" -> olha "Plantão" */ if (/^(?:[A-ZÀ-Ú][a-zà-ú]+\s+){1,3}Batalh[ãa]o\b/.test(String(orgao).trim()) && /^(Primeiro|Segundo|Terceiro|Quarto|Quinto|Sexto|Sétimo|Oitavo|Nono|Décimo|Vigésimo|Trigésimo|Quadragésimo|Quinquagésimo)/.test(String(orgao).trim())) return "pelo";
  return ["Posto", "Anexo", "Juizado", "Batalhão", "Foro", "Juízo", "Departamento", "Comando", "Distrito", "Pelotão", "Grupamento", "Núcleo", "Plantão", "Tribunal", "Centro", "Fórum"].includes(p) ? "pelo" : "pela"; };
const UF_TR = { "01":"AC","02":"AL","03":"AP","04":"AM","05":"BA","06":"CE","07":"DF","08":"ES","09":"GO","10":"MA","11":"MT","12":"MS","13":"MG","14":"PA","15":"PB","16":"PR","17":"PE","18":"PI","19":"RJ","20":"RN","21":"RS","22":"RO","23":"RR","24":"SC","25":"SE","26":"SP","27":"TO" };
function antesMesmaFrase(str, idx, jan) {
  const trecho = str.slice(Math.max(0, idx - (jan || 65)), idx);
  const ult = Math.max(trecho.lastIndexOf("."), trecho.lastIndexOf(";"), trecho.lastIndexOf("\n"));
  return ult >= 0 ? trecho.slice(ult + 1) : trecho;
}
function penaTj(txt) {
  const s = String(txt || "");
  const re = /pena (?:privativa de liberdade |definitiva |final |concreta |fixada ){0,2}(?:em |de )([^.;\n]{1,120}?)\s+de (reclus[ãa]o|deten[çc][ãa]o|pris[ãa]o simples)(?:,?\s*(?:e|mais)\s+\d+(?:\s*\([^)]*\))?\s*dias?-?multa)?,?\s+(?:no|em) regime (?:inicial(?:mente)? )?(?:o )?(fechado|semiaberto|semi-aberto|aberto)/gi;
  let m, ultimo = null;
  while ((m = re.exec(s))) {
    if (/\d+\s+a\s+\d+/i.test(m[1])) continue;
    const antes = antesMesmaFrase(s, m.index, 65);
    if (/\b(?:afasto|pretendid[oa]|pleitead[oa]|requerid[oa]|sugerid[oa]|m[ií]nim[ao]?|m[aá]xim[ao]?|base|provis[óo]ri[ao]|intermedi[áa]ri[ao]|superar|superior|inferior|exceder|art\.?\s*44)\b/i.test(antes)) continue;
    const qtd = m[1].replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim()
      .replace(/(\d+ (?:anos?|meses|mês))\s+(?=\d)/g, "$1, ").replace(/,\s*e\s+/g, " e ");
    if (!/\d/.test(qtd)) continue;
    const esp = m[2].toLowerCase().replace("reclusao", "reclusão").replace("detencao", "detenção").replace("prisao", "prisão");
    ultimo = `${qtd} de ${esp} em regime ${m[3].toLowerCase().replace("-", "")}`;
  }
  return ultimo;
}

// =====================================================================
// Análise dos anexos no padrão do Velvet (motivo, decisões, juízo, apensos).
// Tudo local, sem rede. O motor de crimes acima é cópia fiel do Velvet.
// =====================================================================

const ANO_MAX_CNJ = new Date().getFullYear() + 1;
const MESES = { janeiro: 1, fevereiro: 2, marco: 3, abril: 4, maio: 5, junho: 6, julho: 7, agosto: 8, setembro: 9, outubro: 10, novembro: 11, dezembro: 12 };
const sa = (s) => semAcento(String(s || ""));

// ---------- leis citadas no texto livre ----------
// Código de processo, execução, Constituição etc. não são crimes: ficam de fora.
const LEI_IGNORAR = new Set(["3689", "7210", "9099", "13105", "5869", "13964", "12403"]);

// Contexto que indica a imputação/condenação (e não citação de doutrina ou jurisprudência).
const CTX_IMPUTACAO = /INCURS|DENUNCI|IMPUTA|CAPITULA|TIPIFICA|PRATICA D[OA]S? (CRIME|DELITO)|CRIME PREVISTO|DELITO PREVISTO|CONDENO|CONDENAD|ABSOLV|ACUSAD|INDICIAD|AUTUAD|FLAGRANTE|PRONUNCI|QUEIXA-?CRIME|INFRA[CÇ][AÃ]O PENAL|NAS PENAS D|NAS SANC/;
const CTX_DOUTRINA = /\b(?:DOUTRINA|JURISPRUDENCIA|PRECEDENTE|SUMULA|EMENTA|EXEMPLO)\b/;

// Lê "art. 157, § 2º, II, do CP", "artigo 33, caput, da Lei 11.343/06", "arts. 129, § 9º, e 147 do CP".
const PADROES_LEI = [
  ["3689", /PROCESSO PENAL|\bCPP\b|3\.?689/], ["7210", /EXECUC(?:AO|OES) PENA|\bLEP\b|7\.?210/], ["CF", /CONSTITUICAO|\bCRFB\b|\bCF\/88\b|\b(?:DA|NA)\s+CF\b/],
  ["13105", /PROCESSO CIVIL|\bCPC\b/], ["9503", /TRANSITO|\bCTB\b|9\.?503/], ["3688", /CONTRAVEN|\bLCP\b|3\.?688/],
  ["11340", /MARIA DA PENHA|11\.?340/], ["11343", /LEI DE DROGAS|ANTIDROGAS|11\.?343/], ["10826", /DESARMAMENTO|10\.?826/],
  ["8069", /\bECA\b|CRIANCA E DO ADOLESCENTE|8\.?069/],
  ["9605", /CRIMES AMBIENTAIS|MEIO AMBIENTE|9\.?605/], ["12850", /ORGANIZACAO CRIMINOSA|12\.?850/],
  ["10741", /ESTATUTO DO IDOSO|PESSOA IDOSA|10\.?741/], ["9455", /LEI DE TORTURA|CRIMES? DE TORTURA|9\.?455/],
  ["7716", /LEI DO RACISMO|PRECONCEITO DE RACA|7\.?716/], ["9613", /LAVAGEM DE DINHEIRO|LAVAGEM DE CAPITAIS|9\.?613/],
  ["13869", /ABUSO DE AUTORIDADE|13\.?869/],
  ["2848", /CODIGO PENAL|\bCPB?\b|2\.?848/],
];
// A primeira lei citada depois do artigo é a dele ("art. 129, § 9º, do CP, na forma da Lei 11.340" = CP).
function primeiraLei(jan) {
  const raw = String(jan || "");
  const u = sa(raw);
  let melhor = null, pos = Infinity;
  for (const [lei, re] of PADROES_LEI) { const m = u.match(re); if (m && m.index < pos) { pos = m.index; melhor = lei; } }
  // CF em caixa alta explícita (ignora abreviação "cf." = conforme/confira)
  const mCf = raw.match(/\bCF\b(?!\.\s*(?:fl|p|doc|id|den[úu]ncia|senten[çc]a|ac[óo]rd[ãa]o|\d))/);
  if (mCf && mCf.index < pos) { pos = mCf.index; melhor = "CF"; }
  const g = u.match(/\bLEI\s*(?:FEDERAL\s*)?(?:N[ºO°.]*\s*)?(\d{1,2}\.?\d{3})\b/);
  if (g && g.index < pos) melhor = g[1].replace(".", "");
  return melhor;
}
function extrairArtigos(texto) {
  const t = String(texto || "").replace(/\s+/g, " ").replace(/[°]/g, "º");
  const achados = [];
  const re = /\b(art(?:igo)?s?\.?)\s*(\d{1,3})\s*º?(?:\s*-\s*([A-Za-z])\b|\s+([A-D])\b(?=\s*(?:,|§|par[áa]grafo|inc|\bd[oa]\b|\bc\s*\/\s*c\b|$))|([A-Z])\b)?/gi;
  const romanos = (s) => {
    const limpo = String(s || "").replace(/\b(?:v\.?\s*fls?\.?|fls?\.?|folhas?|p[áa]gs?\.?)\s*\d*/gi, " ");
    return limpo.match(/\b([IVX]{1,5})\b(?![a-zà-ú])/g) || [];
  };
  const parsePartesDisp = (blocoDisp) => {
    let dispPars = blocoDisp.replace(/§§\s*/g, "§ ");
    // Expande listas de 2, 3 ou mais parágrafos ("§§ 1º, 2º e 3º") iterativamente
    let prevDisp;
    do {
      prevDisp = dispPars;
      dispPars = dispPars.replace(/(§[^§]*?)(?:,?\s*\be\b|,\s*)\s*(\d+\s*º(?:\s*-\s*[A-Da-d]\b|\s+[A-D]\b)?)/gi, "$1, § $2");
    } while (dispPars !== prevDisp);
    const pedacos = dispPars.split(/(?=§|par[áa]grafo)/i);
    const antesPar = pedacos[0] || "";
    const pu = /par[áa]grafo [úu]nico/i.test(blocoDisp);
    const partes = [];
    if (pu) {
      partes.push({ par: "UNICO", incs: romanos(blocoDisp.replace(/par[áa]grafo [úu]nico/i, "")) });
    } else {
      const incBase = romanos(antesPar.replace(/\bcaput\b/i, ""));
      if (incBase.length || pedacos.length === 1) partes.push({ par: null, incs: incBase });
      for (const p of pedacos.slice(1)) {
        const pm = p.match(/^(?:§+|par[áa]grafo)\s*(\d+)\s*º?(?:\s*-\s*([A-Da-d])\b|\s+([A-D])\b(?=\s*(?:,|inc|\bd[oa]\b|\bc\s*\/\s*c\b|$))|([A-D])\b)?/i);
        if (!pm) continue;
        const parLetra = (pm[2] || pm[3] || pm[4] || "").toUpperCase();
        partes.push({ par: `${parseInt(pm[1], 10)}${parLetra}`, incs: romanos(p.slice(pm[0].length)) });
      }
      if (!partes.length) partes.push({ par: null, incs: [] });
    }
    return partes;
  };
  let m;
  while ((m = re.exec(t))) {
    const ini = m.index;
    const ehPlural = /s\.?$/i.test(m[1]);
    const resto = t.slice(ini + m[0].length, ini + m[0].length + 240);
    const c1 = resto.search(/\bart(?:igo)?s?\.?\s*\d|;/i);
    const cPv = resto.indexOf(";");
    let c2 = -1;
    const reFimFrase = /\.\s+([A-ZÀ-Ú][A-Za-zÀ-ú]*)/g;
    let mf;
    while ((mf = reFimFrase.exec(resto))) {
      const antesPt = resto.slice(Math.max(0, mf.index - 12), mf.index);
      // Não corta em abreviações jurídicas ("inc. II", "par. único", "al. A", "n. 11.343", "fls. 10") nem algarismos romanos
      if (/\b(?:inc|par|art|arts|al|n|nº|fl|fls|p|v|cf|cap)$/i.test(antesPt)) continue;
      if (/^[IVX]{1,5}$/.test(mf[1])) continue;
      c2 = mf.index;
      break;
    }
    const corte = (c1 >= 0 && c2 >= 0) ? Math.min(c1, c2) : (c1 >= 0 ? c1 : c2);
    const jan = corte >= 0 ? resto.slice(0, corte) : resto.slice(0, 160);
    const limMesmaFrase = [c2, cPv, 120].filter((x) => x >= 0).reduce((a, b) => Math.min(a, b), 120);
    const lei = primeiraLei(jan) || primeiraLei(resto.slice(0, limMesmaFrase));
    const ctx = sa(t.slice(Math.max(0, ini - 220), ini + 40));
    const imput = CTX_IMPUTACAO.test(ctx) && !(CTX_DOUTRINA.test(ctx) && !/\b(?:CONDENO|DENUNCI|ABSOLVO|INCURS|IMPUTA)\b/.test(ctx));
    // Aceita letra com hífen ("217-A", "217 - A"), colada maiúscula ("217A"), ou separada por espaço SOMENTE se maiúscula ("217 A do CP")
    const letra = m[3]
      ? m[3].toUpperCase()
      : (m[4] && /^[A-D]$/.test(m[4]) ? m[4] : (m[5] && /^[A-Z]$/.test(m[5]) ? m[5] : null));
    // dispositivo do artigo: até "c/c", "do", "da", "na forma" (o que vier antes); remove referências parentéticas de folhas/páginas
    const dispBruto = jan.split(/c\s*\/\s*c|\bd[oa]s?\s+(?=C[óo]digo|Lei|CP|CTB|LCP|Decreto|Estatuto)|\bna forma\b|\bambos\b|\btodos\b/i)[0];
    const disp = dispBruto.replace(/\(\s*(?:fls?\.?|folhas?|p[áa]gs?\.?|id\.?|mov\.?|evento)\b[^)]*\)/gi, " ");
    const janTent = resto.slice(0, 140).replace(/\bart(?:igo)?s?\.?\s*(?!0*14\b)\d[\s\S]*$/i, "");
    const tentativa = /(?:c\s*\/\s*c|combinad[oa]\s+com|na\s+forma\s+do)\s*(?:o\s*)?(?:art(?:igo)?\.?\s*)?0*14\s*,?\s*(?:inc(?:iso)?\.?\s*)?II\b|na\s+(?:forma|modalidade)\s+tentada\b/i.test(janTent);

    // Localiza artigos extras em listas ("arts. 129, § 9º, e 147" ou "arts. 155, § 4º, IV, e 157, § 2º, II") fatiando cada bloco para não cruzar parágrafos
    const extras = [];
    const reLista = /(?:,|\be\b)\s*(\d{2,3})(?:\s*-\s*([A-Za-z])\b)?(?=\s*(?:,|\be\b|$|§|par[áa]grafo|inc|caput|º))/gi;
    let ml;
    while ((ml = reLista.exec(disp))) {
      const n = parseInt(ml[1], 10);
      const antes = disp.slice(0, ml.index).trim();
      const depois = disp.slice(ml.index + ml[0].length);
      if (/^\s*[º°]/.test(depois)) continue; // é parágrafo ordinal (ex.: "§§ 1º e 12º")
      if (/(?:§§|par[áa]grafos)\s*\d+\s*[º°]?(?:\s*(?:,|e)\s*\d+\s*[º°]?)*\s*(?:,|e)?\s*$/i.test(antes.slice(-36))) continue;
      if (/(?:§|inc(?:iso)?s?\.?|fls?\.?|folhas?|p[áa]gs?\.?|id\.?|evento|mov\.?)\s*(?:\d+\s*(?:,|e)\s*)*$/i.test(antes.slice(-28))) continue;
      if (n === 14) continue;
      // Em singular ("art. 155 ..."), só aceita outro artigo se houver vírgula/e limpo sem parecer folha/página
      if (!ehPlural && /\b(?:fls?\.?|folhas?|p[áa]gs?\.?|id\.?|autos|evento)\b/i.test(antes.slice(-40))) continue;
      if (n && n !== parseInt(m[2], 10)) {
        extras.push({ idx: ml.index, fimMatch: ml.index + ml[0].length, art: n, letra: ml[2] ? ml[2].toUpperCase() : null });
      }
    }

    const dispPrincipal = extras.length ? disp.slice(0, extras[0].idx) : disp;
    for (const pt of parsePartesDisp(dispPrincipal)) {
      achados.push({ art: parseInt(m[2], 10), letra, lei, imput, pos: ini, par: pt.par, incs: pt.incs, tentativa });
    }
    for (let k = 0; k < extras.length; k++) {
      const ex = extras[k];
      const fimBloco = (k + 1 < extras.length) ? extras[k + 1].idx : disp.length;
      const dispExtra = disp.slice(ex.fimMatch, fimBloco);
      for (const pt of parsePartesDisp(dispExtra)) {
        achados.push({ art: ex.art, letra: ex.letra, lei, imput, pos: ini + 1 + k, par: pt.par, incs: pt.incs, tentativa: false });
      }
    }
  }
  return achados;
}
function refEscrivao(a) {
  const lei = a.lei === "2848" ? "CP" : `LEI ${a.lei}`;
  const art = `ART ${a.art}${a.letra ? a.letra : ""}`;
  const par = a.par === "UNICO" ? " PAR UNICO" : a.par ? ` PAR ${a.par}` : "";
  return a.incs.length ? a.incs.map((i) => `${art}${par} INC ${i} ${lei}`) : [`${art}${par} ${lei}`];
}

// Motivo: só artigos que viram crime pela planilha do Velvet.
function analisarMotivos(texto) {
  const arts = extrairArtigos(texto);
  const itens = new Map();
  let algumImput = false;
  for (const a of arts) {
    let lei = a.lei;
    if (!lei && a.imput) lei = "2848"; // "incurso no art. 155" sem lei: Código Penal
    if (!lei || LEI_IGNORAR.has(lei) || lei === "CF") continue;
    if (lei === "2848" && a.art < 121) continue; // parte geral do CP (pena, regime, concurso...)
    const refs = refEscrivao(Object.assign({}, a, { lei }));
    if (a.tentativa) refs.push("ART 14 INC II CP");
    const chave = refs.join("+");
    const ant = itens.get(chave);
    if (ant) { ant.vezes++; ant.imput = ant.imput || a.imput; if (a.imput) algumImput = true; continue; }
    const al = [];
    const nome = descrever(refs, al);
    if (!nome) continue;
    itens.set(chave, { refs, nome, rotulo: rotuloArt(a.art + (a.letra ? "-" + a.letra : ""), a.par === "UNICO" ? "PU" : a.par ? `${parseInt(a.par, 10)}§${a.par.replace(/^\d+/, "")}` : null, a.incs) + " " + nomeLei(lei), imput: a.imput, vezes: 1, alertas: al });
    if (a.imput) algumImput = true;
  }
  const lista = [...itens.values()];
  const usar = algumImput ? lista.filter((i) => i.imput) : lista;
  const alertas = [];
  // mesmo crime com parágrafos diferentes (roubo § 2º, II e § 2º-A, I) sai junto: "roubo (A e B)"
  const porNome = new Map();
  for (const i of usar) {
    let n = i.nome;
    const ehTent = /^tentativa de /.test(n);
    if (ehTent) n = n.replace(/^tentativa de /, "");
    const mm = n.match(/^(.*?)\s*(\((?:[^()]|\([^()]*\))*\))?$/);
    const base = (ehTent ? "tentativa de " : "") + (mm ? mm[1] : n);
    const exp = mm && mm[2] ? mm[2].slice(1, -1) : null;
    if (!porNome.has(base)) porNome.set(base, []);
    if (exp && !porNome.get(base).includes(exp)) porNome.get(base).push(exp);
  }
  const partes = [...porNome.entries()].map(([n, ex]) => (ex.length ? `${n} (${ex.join(" e ")})` : n));
  const motivo = partes.length ? (partes.length === 1 ? partes[0] : partes.slice(0, -1).join(", ") + " e " + partes[partes.length - 1]) : null;
  if (usar.some((i) => i.refs.some((r) => /LEI 9503/.test(r)))) alertas.push("Crime de trânsito: sinalizar (flag) sempre.");
  if (usar.some((i) => i.refs.some((r) => /^(?:ART 28\b.*LEI 11343|ART 16\b.*LEI 6368)/.test(r)))) alertas.push("Porte de entorpecente: sinalizar (flag) sempre.");
  if (algumImput && lista.length > usar.length) alertas.push(`Outros artigos citados no documento (fora da imputação): ${lista.filter((i) => !i.imput).map((i) => i.rotulo).join("; ")}.`);
  return { artigos: lista, motivo, alertas };
}

// ---------- datas ----------
function dataValidaBr(d, mes, a) {
  if (a < 1900 || a > 2100 || mes < 1 || mes > 12 || d < 1 || d > 31) return false;
  const dt = new Date(a, mes - 1, d);
  if (dt.getFullYear() !== a || dt.getMonth() !== mes - 1 || dt.getDate() !== d) return false;
  const limiteFuturo = new Date();
  limiteFuturo.setDate(limiteFuturo.getDate() + 1);
  return dt <= limiteFuturo;
}
function dataBr(t) {
  const m = String(t || "").match(/\b(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})\b/);
  if (m && dataValidaBr(Number(m[1]), Number(m[2]), Number(m[3]))) {
    return `${m[1].padStart(2, "0")}.${m[2].padStart(2, "0")}.${m[3]}`;
  }
  const e = sa(t).match(/\b(\d{1,2})\s*(?:º)?\s*DE\s+(JANEIRO|FEVEREIRO|MARCO|ABRIL|MAIO|JUNHO|JULHO|AGOSTO|SETEMBRO|OUTUBRO|NOVEMBRO|DEZEMBRO)\s+DE\s+(\d{4})/);
  if (e) {
    const mes = MESES[e[2].toLowerCase()];
    if (dataValidaBr(Number(e[1]), mes, Number(e[3]))) {
      return `${e[1].padStart(2, "0")}.${String(mes).padStart(2, "0")}.${e[3]}`;
    }
  }
  return null;
}
const RE_DATA_NAO_DEC = /\b(?:LEI|DECRETO(?:-LEI)?|PORTARIA|RESOLUCAO|CONSTITUICAO|MEDIDA\s+PROVISORIA|NASCID[OA]|AUDIENCIA|DESIGNAD[OA]|PAUTA|PRESCRICAO)\b[^.;\n]{0,40}$/;
// Data da decisão: a do documento (metadado) ou a última data por extenso do texto (fecho "Cidade, 12 de março de 2024").
function dataDoc(texto, metaData, uPre) {
  const md = dataBr(metaData);
  if (md) return md;
  const u = uPre || sa(texto);
  const todas = [...u.matchAll(/\b\d{1,2}\s*(?:º)?\s*DE\s+(?:JANEIRO|FEVEREIRO|MARCO|ABRIL|MAIO|JUNHO|JULHO|AGOSTO|SETEMBRO|OUTUBRO|NOVEMBRO|DEZEMBRO)\s+DE\s+\d{4}/g)];
  for (let i = todas.length - 1; i >= 0; i--) {
    const antes = u.slice(Math.max(0, todas[i].index - 45), todas[i].index);
    if (RE_DATA_NAO_DEC.test(antes)) continue;
    const dt = dataBr(todas[i][0]);
    if (dt) return dt;
  }
  const rawTxt = String(texto || "");
  const num = [...rawTxt.matchAll(/\b(?:data|em|aos?)\s*:?\s*(\d{1,2}[\/.]\d{1,2}[\/.]\d{4})/gi)];
  for (let i = num.length - 1; i >= 0; i--) {
    if (/(?:nascid[oa](?:\s*\([oa]\))?|audi[êe]ncia|designad[oa]|lei\s+n[ºo°.]*)\s+$/i.test(rawTxt.slice(Math.max(0, num[i].index - 28), num[i].index))) continue;
    const dt = dataBr(num[i][1]);
    if (dt) return dt;
  }
  return null;
}

// ---------- decisões (condenação, absolvição, extinção, suspensão, arquivamento) ----------
function qtdPena(s) {
  return s.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim()
    .replace(/\b(\d+)\s*(anos?|mes(?:es)?|m[eê]s|dias?)\b/gi, (x, n, u) => `${parseInt(n, 10)} ${u.toLowerCase()}`)
    .replace(/(\d+ (?:anos?|meses|mês))\s*,?\s+(?=\d)/g, "$1, ").replace(/,\s*e\s+/g, " e ")
    .replace(/\s*,\s*$/, "");
}
function analisarDecisoes(texto, metaData) {
  const t = String(texto || "")
    .replace(/\uFB00/g, "ff").replace(/\uFB01/g, "fi").replace(/\uFB02/g, "fl")
    .replace(/\uFB03/g, "ffi").replace(/\uFB04/g, "ffl").replace(/ß/g, "ss")
    .normalize("NFC").replace(/\s+/g, " ");
  const u = sa(t);
  const data = dataDoc(t, metaData, u);
  const em = data ? ` em ${data}` : " em [data]";
  const out = [];
  const alertas = [];

  // Separa Relatório de Dispositivo quando possível (se houver 2º "Diante do exposto" só para liberdade/custas, mantém o que traz a decisão principal)
  const dispMatches = [...u.matchAll(/\b(?:ANTE O EXPOSTO|ISTO POSTO|ISSO POSTO|PELO EXPOSTO|POR TODO O EXPOSTO|EM FACE DO EXPOSTO|DIANTE DO EXPOSTO|POSTO ISSO|DISPOSITIVO\s*:|EX POSITIS)\b/g)];
  let dispIdx = -1;
  if (dispMatches.length) {
    const RE_VERBO_DEC = /\b(?:CONDENO|ABSOLVO|JULGO|EXTINTA|EXTINCAO|ARQUIV|SUSPEN|IMPROCEDENTE|PROCEDENTE|CONDENAR|ABSOLVER)\b/;
    for (let i = dispMatches.length - 1; i >= 0; i--) {
      const idx = dispMatches[i].index;
      if (u.length - idx >= 25 && RE_VERBO_DEC.test(u.slice(idx))) {
        dispIdx = idx;
        break;
      }
    }
    if (dispIdx < 0) dispIdx = dispMatches[dispMatches.length - 1].index;
  }
  const uDisp = (dispIdx >= 0 && u.length - dispIdx >= 25) ? u.slice(dispIdx) : u;
  const tDisp = (dispIdx >= 0 && t.length - dispIdx >= 25) ? t.slice(dispIdx) : t;

  // condenação com pena privativa (ignora "condeno ao pagamento de custas/honorários" e incidentes)
  // Verifica pedido/pleito de petição localmente antes de cada match (evita suprimir acórdão que recita "defesa pleiteia absolvição... dou provimento para condenar")
  const RE_PEDIDO_ANTES = /(?:REQUER|PLEITEIA|POSTULA|PUGNA|PEDE|OPINA|MANIFESTA)[^.]{0,55}$/;
  const temMatchNaoPedido = (reAlvo) => {
    const g = new RegExp(reAlvo.source, "g");
    let mm;
    while ((mm = g.exec(uDisp))) {
      const ant = uDisp.slice(Math.max(0, mm.index - 65), mm.index);
      if (!RE_PEDIDO_ANTES.test(ant)) return true;
    }
    return false;
  };
  const uDispSemCustas = uDisp.replace(/\bCONDENO\b[^.;]{0,50}\b(?:CUSTAS|HONORARIOS|DESPESAS\s+PROCESSUAIS)\b/g, "");
  const mProc = /JULGO\s+(?:(?:PARCIALMENTE|TOTALMENTE)\s+)?PROCEDENTE\b/.exec(uDispSemCustas);
  const procPenal = !!(mProc && !/^\s*(?:O\s+)?(?:PEDIDO|PLEITO|REQUERIMENTO|INCIDENTE)\s+(?:DA\s+DEFESA\s+)?DE\s+(?:REVOGACAO|LIBERDADE|RESTITUICAO|HABILITACAO|DESBLOQUEIO|PROGRESSAO|LIVRAMENTO|REVISAO|RELAXAMENTO)/.test(uDispSemCustas.slice(mProc.index + mProc[0].length, mProc.index + mProc[0].length + 95)));
  const condena = /\bCONDENO\b/.test(uDispSemCustas) || procPenal || /(?:DOU|DANDO|DEI|DERAM)\s+PROVIMENTO[^.]{0,80}PARA\s+CONDENAR/.test(uDisp) || temMatchNaoPedido(/(?:CONDENAR\s+(?:OS?\s+R[ÉE]US?|AS?\s+R[ÉE]S?|OS?\s+(?:APELAD[OA]S?|ACUSAD[OA]S?|DENUNCIAD[OA]S?|RECORRID[OA]S?))|DAR\s+PROVIMENTO[^.]{0,80}PARA\s+CONDENAR)/);
  const mAbsSum = /ABSOLVICAO SUMARIA/.exec(uDisp);
  const absSumReal = !!(mAbsSum && !/(?:REQUER|PLEITEIA|POSTULA|PUGNA|PEDE|OPINA|PEDIDO DE|PLEITO DE|INDEFIRO|INDEFERID|NAO E CASO DE)[^.]{0,40}$/.test(uDisp.slice(Math.max(0, mAbsSum.index - 45), mAbsSum.index)));
  const mImp = /JULGO\s+(?:TOTALMENTE\s+)?IMPROCEDENTE\b/.exec(uDisp);
  const impPenal = !!(mImp && !/^\s*(?:O\s+)?(?:PEDIDO|PLEITO|REQUERIMENTO|INCIDENTE)\s+(?:DA\s+DEFESA\s+)?DE\s+(?:REVOGACAO|LIBERDADE|RESTITUICAO|HABILITACAO|DESBLOQUEIO|PROGRESSAO|LIVRAMENTO|REVISAO|RELAXAMENTO)/.test(uDisp.slice(mImp.index + mImp[0].length, mImp.index + mImp[0].length + 90)));
  const absolve = /\bABSOLVO\b/.test(uDisp) || impPenal || absSumReal || /(?:DOU|DANDO|DEI|DERAM)\s+PROVIMENTO[^.]{0,80}PARA\s+ABSOLVER/.test(uDisp) || temMatchNaoPedido(/(?:ABSOLVER\s+(?:OS?\s+R[ÉE]US?|AS?\s+R[ÉE]S?)|(?:JULGO|DECRETO|DECLARO|PROFIRO)[^.]{0,30}ABSOLVICAO|DAR\s+PROVIMENTO[^.]{0,80}PARA\s+ABSOLVER)/);

  const extrairPenasDe = (alvoTxt) => {
    const lista = [];
    const coletarComRegex = (reObj) => {
      let m;
      while ((m = reObj.exec(alvoTxt))) {
        if (/\d+\s+a\s+\d+/i.test(m[1])) continue; // pena abstrata (ex.: "2 a 8 anos")
        const q = qtdPena(m[1]);
        if (!/\d/.test(q)) continue;
        const antesPena = antesMesmaFrase(alvoTxt, m.index, 65);
        if (/\b(?:afasto|pretendid[oa]|pleitead[oa]|requerid[oa]|sugerid[oa]|m[ií]nim[ao]?|m[aá]xim[ao]?|base|provis[óo]ri[ao]|intermedi[áa]ri[ao]|superar|superior|inferior|exceder|art\.?\s*44)\b/i.test(antesPena)) continue;
        const depois = alvoTxt.slice(m.index, m.index + 400);
        let regime = null;
        const reReg = /regime (?:inicial(?:mente)? )?(?:o )?(fechado|semiaberto|semi-aberto|aberto)/gi;
        let mr;
        while ((mr = reReg.exec(depois))) {
          const antReg = depois.slice(Math.max(0, mr.index - 35), mr.index);
          if (/\b(?:incab[ií]vel|inadequado|inapropriado|indefiro|afasto|n[ãa]o\s+cabe|descarto|vedado)\b/i.test(antReg)) continue;
          regime = mr[1].toLowerCase().replace("-", "");
          break;
        }
        const esp = m[2].toLowerCase().replace("reclusao", "reclusão").replace("detencao", "detenção").replace("prisao", "prisão");
        const pStr = `${q} de ${esp}${regime ? " em regime " + regime : ""}`;
        if (!lista.includes(pStr)) lista.push(pStr);
      }
    };
    coletarComRegex(/pena (?:privativa de liberdade |definitiva |final |concreta |fixada ){0,2}(?:em |de )([^.;]{3,90}?)\s+de (reclus[ãa]o|deten[çc][ãa]o|pris[ãa]o simples)/gi);
    if (!lista.length) {
      coletarComRegex(/\bcondeno\b[^.;]{0,50}?\s+[àa]\s+([^.;]{3,70}?)\s+de\s+(reclus[ãa]o|deten[çc][ãa]o|pris[ãa]o simples)/gi);
    }
    return lista;
  };
  let penas = extrairPenasDe(tDisp);
  if (!penas.length && tDisp !== t) penas = extrairPenasDe(t);
  if (!penas.length) {
    const penaDisp = penaTj(tDisp) || penaTj(t);
    if (penaDisp) penas.push(penaDisp);
  }
  if (condena && penas.length) {
    const p = penas[penas.length - 1]; // a última costuma ser a definitiva
    const mSursis = /\b(?:SURSIS|SUSPENSAO CONDICIONAL DA PENA)\b/.exec(uDisp);
    const sursisNegado = !!(mSursis && /(?:INCABIVEL|INDEFIRO|INDEFERID|DEIXO DE|NAO FAZ JUS|NAO PREENCHE|NAO CABE|VEDAD|INVIABILIZ|REVOG|IMPOSSIVEL|NAO CONCEDO|DESCABID)[^.]{0,55}$/.test(uDisp.slice(Math.max(0, mSursis.index - 60), mSursis.index)));
    if (mSursis && !sursisNegado) {
      const janSursis = uDisp.slice(mSursis.index, mSursis.index + 160);
      const anos = (janSursis.match(/PERIODO DE (\d+)/) || janSursis.match(/(\d+)\s*\(?[A-Z ]*\)?\s*ANOS/) || [])[1];
      out.push({ tipo: "condenação", texto: `Condenado a ${p.replace(/ em regime \w+$/, "")}${anos ? `, com direito a ${anos} anos de sursis,` : ", com sursis,"}${em}.` });
      if (!anos) alertas.push("Sursis citado sem o período: confira quantos anos.");
    } else {
      out.push({ tipo: "condenação", texto: `Condenado a ${p}${em}.` });
    }
    if (/SUBSTITUI(?:DA|O|I)[^.]{0,80}RESTRITIV/.test(uDisp) && !/(?:INCABIVEL|INDEFIRO|NAO CABE|DEIXO DE|NAO FAZ JUS)[^.]{0,45}SUBSTITUI/.test(uDisp)) {
      alertas.push("A pena foi substituída por restritiva de direitos: confira se a situação deve citar a pena restritiva.");
    }
    if (penas.length > 1 && new Set(penas).size > 1) alertas.push(`Mais de uma pena no documento (${[...new Set(penas)].join(" | ")}): usei a última, confira a definitiva.`);
  } else if (condena && /PRESTACAO DE SERVICOS? A COMUNIDADE/.test(uDisp)) {
    const q = (tDisp.match(/presta[çc][ãa]o de servi[çc]os? [àa] comunidade[^.]{0,60}?(\d+\s*(?:\([^)]*\)\s*)?(?:anos?|meses|horas))/i) || [])[1];
    out.push({ tipo: "condenação", texto: `Condenado a ${q ? qtdPena(q) + " de " : ""}prestação a serviços comunitários${em}.` });
  } else if (condena && /DIAS-MULTA|PENA DE MULTA/.test(uDisp) && !/RECLUS|DETENC/.test(uDisp)) {
    out.push({ tipo: "condenação", texto: `Condenado ao pagamento de pena de multa${em}.` });
  } else if (condena && !absolve) {
    alertas.push("Há condenação no documento, mas a pena não foi lida: confira no anexo.");
  }
  if (absolve && !condena) out.push({ tipo: "absolvição", texto: `Absolvido${em}.` });
  else if (absolve && condena) alertas.push("Condenação e absolvição no mesmo documento (crimes diferentes?): separe por motivo, ex.: \"Absolvido por roubo em [data].\"");

  // extinção da punibilidade (evita falsos positivos em extinção cível/incidental sem resolução de mérito)
  const mExt = /EXTINTA A PUNIBILIDADE|EXTINCAO DA PUNIBILIDADE|JULGO EXTINTA(?=\s+(?:A\s+)?(?:PUNIBILIDADE|PENA))/.exec(uDisp);
  const extNegada = !!(mExt && /(?:REQUER|PLEITEIA|POSTULA|PUGNA|PEDE|PEDIDO DE|INDEFIRO|INDEFERID|NAO OCORREU|NAO SE VERIFICA|NAO HA|AFASTO A|REJEITO A)[^.]{0,45}$/.test(uDisp.slice(Math.max(0, mExt.index - 50), mExt.index)));
  if (mExt && !extNegada) {
    const ctxExt = uDisp.slice(Math.max(0, mExt.index - 120), mExt.index + 160);
    if (/CUMPRIMENTO DA PENA|INTEGRAL CUMPRIMENTO|PENA CUMPRIDA/.test(ctxExt)) out.push({ tipo: "extinção", texto: `Extinção da punibilidade por cumprimento da pena${em}.` });
    else if (/INDULTO/.test(ctxExt)) out.push({ tipo: "extinção", texto: `Concessão de benefício de indulto${em}.` });
    else if (/PRESCRI/.test(ctxExt) && !/NAO (?:HOUVE|OCORREU|SE VERIFICA)[^.]{0,30}PRESCRI/.test(ctxExt)) out.push({ tipo: "extinção", texto: `Extinta a punibilidade pela prescrição${em}.` });
    else out.push({ tipo: "extinção", texto: `Extinta a punibilidade${em}.` });
    if (/ACORDO DE NAO PERSECUCAO|\bANPP\b/.test(uDisp)) alertas.push("ANPP: não vira situação nem indício, só \"Extinta a punibilidade em [data].\"");
  }
  // suspensões (só no dispositivo e sem negação/revogação)
  const temDesfechoFinal = condena || absolve || (mExt && !extNegada);
  if (!temDesfechoFinal && /SUSPENSAO CONDICIONAL DO PROCESSO|ART(?:IGO)?\.?\s*89 DA LEI (?:N[ºO°.]*\s*)?9\.?099/.test(uDisp) && /(HOMOLOG|DETERMINO|DECRETO|CONCEDO|DEFIRO|PROPOSTA ACEITA|ACEITA A PROPOSTA)/.test(uDisp) && !/(?:REVOG|INDEFIRO|INCABIVEL|NAO ACEIT|DESCUMPR)[^.]{0,50}(?:SUSPENSAO|89)/.test(uDisp)) {
    out.push({ tipo: "suspensão", texto: `Processo suspenso de acordo com a Lei 9099/95 (crime de natureza leve)${em}.` });
  }
  if (!temDesfechoFinal && /ART(?:IGO)?\.?\s*366 DO (?:CPP|CODIGO DE PROCESSO PENAL)/.test(uDisp) && /SUSPEN/.test(uDisp) && !/(?:REVOG|INDEFIRO|LEVANTA|CESSA)[^.]{0,50}(?:SUSPENSAO|366)/.test(uDisp)) {
    out.push({ tipo: "suspensão", texto: `Processo suspenso de acordo com o art. 366 da Lei 3.689/41: (“Se o acusado, citado por edital, não comparecer, nem constituir advogado, ficarão suspensos o processo e o curso do prazo prescricional, podendo o juiz determinar a produção antecipada das provas consideradas urgentes e, se for o caso, decretar prisão preventiva, nos termos do disposto no art. 312.”)${em}.` });
  }
  // arquivamento / baixa
  const arq = uDisp.match(/(DETERMINO O ARQUIVAMENTO|ARQUIVEM-SE|ARQUIVE-SE|PROMOVO O ARQUIVAMENTO|HOMOLOGO O ARQUIVAMENTO|ARQUIVAMENTO DO INQUERITO)[^.]{0,80}/);
  const arqAntes = arq ? uDisp.slice(Math.max(0, arq.index - 60), arq.index) : "";
  const arqNegado = !!(arq && /(?:REQUER|PLEITEIA|POSTULA|PUGNA|PEDE|OPINA|PEDIDO DE|INDEFIRO|INDEFERID|REJEIT|DEIXO DE|NAO HOMOLOG|CONTRARIO AO|IMPOSSIBILIDADE DE)[^.]{0,45}$/.test(arqAntes));
  const arqPosSentenca = !!(arq && /ARQUIVEM?-SE/.test(arq[1]) && (temDesfechoFinal || /(?:TRANSIT|CUMPRID|FORMALIDADE|BAIXA|APOS|OPORTUNAMENTE)/.test(arqAntes)));
  if (arq && !arqNegado && !arqPosSentenca && !/APOS O TRANSITO|OPORTUNAMENTE|COM O TRANSITO|TRANSITADA/.test(arq[0])) out.push({ tipo: "arquivamento", texto: `Arquivado${em}.` });
  const reBaixaG = /BAIXA DEFINITIVA|BAIXADO DEFINITIVAMENTE/g;
  let mBaixa;
  while ((mBaixa = reBaixaG.exec(u))) {
    const ctxBaixa = u.slice(Math.max(0, mBaixa.index - 70), mBaixa.index + 60);
    if (!/APOS O TRANSITO|OPORTUNAMENTE|COM O TRANSITO|TRANSITADA|DECORRIDO O PRAZO|CUMPRIDAS AS FORMALIDADES/.test(ctxBaixa)) {
      out.push({ tipo: "baixa", texto: `Processo baixado${em}.` });
      break;
    }
  }
  if (/TRANSITOU EM JULGADO|TRANSITO EM JULGADO/.test(u)) { const tj = t.match(/tr[âa]nsit\w* em julgado[^.]{0,60}?(\d{1,2}[\/.]\d{1,2}[\/.]\d{4}|\d{1,2}\s+de\s+[a-zç]+\s+de\s+\d{4})/i); const dtTj = tj && dataBr(tj[1]); if (dtTj) out.push({ tipo: "trânsito", texto: `Trânsito em julgado em ${dtTj} (referência, não entra no texto).` }); }

  if (out.length && !data) alertas.push("Data da decisão não encontrada no documento: complete [data].");
  return { decisoes: out, alertas, data };
}

// ---------- juízo (vara / juizado) ----------
function analisarJuizo(texto) {
  const raw = String(texto || "");
  const recorte = raw.length > 32000 ? raw.slice(0, 16000) + " " + raw.slice(-16000) : raw;
  const t = recorte.replace(/\s+/g, " ");
  const vistos = new Map();
  const normNomeJuizo = (s) => {
    // Se vier todo em CAIXA ALTA, normaliza para Title Case legível preservando preposições
    if (s === s.toUpperCase() && /[A-ZÀ-Ú]{4}/.test(s)) {
      return s.toLowerCase().replace(/(^|[\s\-/])([a-zà-ú])/g, (x, sp, ch) => sp + ch.toUpperCase())
        .replace(/\b(De|Do|Da|Dos|Das|E)\b/g, (x) => x.toLowerCase());
    }
    return s;
  };
  const add = (nome) => { const k = sa(nome); if (!vistos.has(k)) vistos.set(k, { nome, vezes: 0 }); vistos.get(k).vezes++; };
  const re = /((?:\d+\s*[ªºa°]\s*)?(?:Vara (?:Federal(?:\s+(?:Criminal|d[ae]s?\s+Execu[çc](?:[ãa]o|[õo]es)\s+Pena(?:l|is)|Mista))?|Criminal(?:\s+Federal)?|do Juizado Especial Criminal|de Inqu[ée]ritos Policiais|de T[óo]xicos|de Plant[ãa]o|[ÚU]nica|Judicial|do J[úu]ri|das?\s+Garantias|da Comarca|Distrital|de Viol[êe]ncia Dom[ée]stica(?: e Familiar)?(?: Contra a Mulher)?|d[ae]s?\s+Execu[çc](?:[ãa]o|[õo]es)\s+(?:Crimina(?:l|is)|Pena(?:l|is))|Regional[^,;.]{0,50}?)|Juizado (?:Especial (?:Adjunto )?(?:Criminal|Federal|C[íi]vel e Criminal)|de Viol[êe]ncia Dom[ée]stica(?: e Familiar)?(?: Contra a Mulher)?)|Unidade Jurisdicional[^,;.]{0,40}?)(?:\s+(?:do Foro|da Comarca|do Foro Regional|da Subse[çc][ãa]o(?: Judici[áa]ria)?)?\s*(?:de|do|da)\s+([A-ZÀ-Ú][A-Za-zÀ-ú'\-]+(?:\s+(?:d[aeo]s?\s+)?[A-ZÀ-Ú][A-Za-zÀ-ú'\-]+){0,3}))?)/gi;
  let m;
  while ((m = re.exec(t))) {
    let nome = m[1].replace(/\s+/g, " ").trim().replace(/^(\d+)\s*[ªºa°]\s*/i, (x, n) => `${parseInt(n, 10)}ª `)
      .replace(/contra a mulher/i, "Contra a Mulher").replace(/\s+(do Foro|da Comarca)\s+de\s+/i, " de ");
    // Evita engolir prosa minúscula ("da cidade que julgou...") capturada por /gi no grupo de cidade
    if (m[2] && /^[a-zà-ú]/.test(m[2])) {
      nome = nome.replace(new RegExp("\\s+(?:do Foro|da Comarca|do Foro Regional|da Subse[çc][ãa]o(?: Judici[áa]ria)?)?\\s*(?:de|do|da)\\s+" + m[2].replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$", "i"), "").trim();
    } else if (m[2]) {
      // Case-sensitive: só corta prosa minúscula ("para julgar", "em que tramita"), nunca nomes de cidades em CAIXA ALTA como "PARÁ DE MINAS"
      const mMin = /\s+(?:que|onde|para|com|por|em|no|na|dest[ae]|nest[ae]|pel[oa]|julgou|tramita|conheceu)\b.*$/.exec(nome);
      if (mMin) nome = nome.slice(0, mMin.index).trim();
    }
    // Evita engolir palavras processuais após o nome da cidade em cabeçalhos CAIXA ALTA
    nome = nome.replace(/\s+(?:Processo|Autos|Poder|Tribunal|Estado|Comarca|Ju[íi]zo|Rua|Avenida|Av\.|CNPJ|CEP|Telefone|Email|E-mail)\b.*$/i, "").trim();
    nome = normNomeJuizo(nome);
    if (/Juizado/i.test(nome) && /^\d+ª/.test(nome)) nome = nome.replace(/^(\d+)ª/, "$1º");
    add(nome);
  }
  const lista = [...vistos.values()].sort((a, b) => b.vezes - a.vezes);
  const ut = sa(t);
  const lei9099Negada = /(?:INAPLICAVEL|NAO SE APLICA|VEDAD[OA]|AFASTA|INCABIVEL|DESCABE|NAO FAZ JUS|NAO PREENCHE|INDEFIRO|INADMISSIVEL|ART\.?\s*41)[^.;]{0,60}9\.?099/.test(ut);
  const leve = /JUIZADO ESPECIAL|TERMO CIRCUNSTANCIADO|\bJECRIM\b/.test(ut) || (!lei9099Negada && /LEI (?:N[ºO°.]*\s*)?9\.?099/.test(ut));
  return { juizos: lista.map((x) => x.nome), principal: lista.length ? lista[0].nome : null, naturezaLeve: leve };
}

// ---------- apensos / processos relacionados ----------
const RE_CNJ = /(?<!\d)(\d{7})-?(\d{2})\.?(\d{4})\.?(\d)\.?(\d{2})\.?(\d{4})(?!\d)/g;
const RE_SAJ_ANTIGO = /(?<!\d)(\d{3}\.\d{2}\.\d{4}\.\d{5,6}-\d|\d{4}\.\d{2,3}\.\d{5,6}-\d|\d{3}\.\d{2}\.\d{5,6}-\d)(?!\d)/g;

const SAJ_TRS = new Set(["01", "02", "04", "06", "12", "20", "24", "26"]);
function montarCNJ(seq7, ano4, j1, tr2, orig4) {
  const s7 = String(seq7 || "").replace(/\D/g, "").padStart(7, "0");
  const a4 = String(ano4 || "").replace(/\D/g, "");
  const o4 = String(orig4 || "").replace(/\D/g, "").padStart(4, "0");
  if (s7.length !== 7 || a4.length !== 4 || o4.length !== 4 || !/^\d$/.test(j1) || !/^\d{2}$/.test(tr2)) return null;
  const anoNum = parseInt(a4, 10);
  const anoMax = new Date().getFullYear() + 1;
  if (anoNum < 1970 || anoNum > anoMax) return null;
  const base = s7 + a4 + j1 + tr2 + o4 + "00";
  let r = 0;
  for (const ch of base) r = (r * 10 + Number(ch)) % 97;
  const dd = String(98 - r).padStart(2, "0");
  const cnj = `${s7}-${dd}.${a4}.${j1}.${tr2}.${o4}`;
  return validarCNJLocal(cnj.replace(/\D/g, "")) ? cnj : null;
}

// Converte numerações antigas (TJMG Siscom, TJSP/SAJ 3 e 4 blocos, TJRJ DCP, e CNJ curto validado por Mod-97) para CNJ 20 dígitos
function converterAntigoParaCnj(rawNum, prinCnj) {
  const prin = String(prinCnj || "").replace(/\D/g, "");
  if (prin.length !== 20) return null;
  const j1 = prin[13];
  const tr2 = prin.slice(14, 16);
  const origAtual = prin.slice(16, 20);
  const s = String(rawNum || "").trim();
  const dig = s.replace(/\D/g, "");
  const anoMax2 = (new Date().getFullYear() + 1) % 100;

  // 1. CNJ curto "NNNNNNN-DD.AAAA" (todos os tribunais): só converte se o DV bater matematicamente (Mod-97) com J.TR.OOOO atual
  const mCurto = /^(\d{7})-(\d{2})\.((?:19|20)\d{2})$/.exec(s);
  if (mCurto) {
    const d20 = mCurto[1] + mCurto[2] + mCurto[3] + j1 + tr2 + origAtual;
    if (validarCNJLocal(d20)) return `${mCurto[1]}-${mCurto[2]}.${mCurto[3]}.${j1}.${tr2}.${origAtual}`;
    return null;
  }

  // Demais regras abaixo são específicas de Tribunais de Justiça Estaduais (J = 8)
  if (j1 !== "8") return null;

  // 2. TJMG (8.13) — Siscom: "0701.20.004461-1", "701.20.004461-1", "701200044611" (12d) ou "0701200044611" (13d)
  if (tr2 === "13" && (dig.length === 12 || dig.length === 13) && (/^\d{12,13}$/.test(s) || /^\d{3,4}\.\d{2}\.\d{6}-\d$/.test(s))) {
    const d13 = dig.padStart(13, "0");
    const orig4 = d13.slice(0, 4);
    const comarcaNum = parseInt(orig4, 10);
    if (!comarcaNum || comarcaNum > 999) return null;
    const aa = parseInt(d13.slice(4, 6), 10);
    const ano4 = String(aa <= anoMax2 ? 2000 + aa : 1900 + aa);
    return montarCNJ(d13.slice(6, 13), ano4, "8", "13", orig4);
  }

  // 3. TJRJ (8.19) — DCP antigo: "AAAA.OOO.NNNNNN-D" (ex.: 2009.001.016394-5)
  const mRj = /^((?:19|20)\d{2})\.(\d{3})\.(\d{5,6})-\d$/.exec(s);
  if (mRj && tr2 === "19") {
    return montarCNJ(mRj[3], mRj[1], "8", "19", "0" + mRj[2]);
  }

  // 4. SAJ 4 blocos: "FFF.RR.AAAA.NNNNNN-D" (apenas TJs SAJ reais!)
  const mSaj4 = /^(\d{3})\.(\d{2})\.((?:19|20)\d{2})\.(\d{5,6})-\d$/.exec(s);
  if (mSaj4 && SAJ_TRS.has(tr2)) {
    let orig4 = "0" + mSaj4[1];
    if (tr2 === "26" && mSaj4[1] === "583") {
      if (mSaj4[2] === "00") orig4 = "0100";
      else if (mSaj4[2] === "50") orig4 = "0050";
      else {
        const regNum = parseInt(mSaj4[2], 10);
        if (regNum >= 1 && regNum <= 20) orig4 = "00" + mSaj4[2];
        else return null;
      }
    }
    return montarCNJ(mSaj4[4], mSaj4[3], "8", tr2, orig4);
  }

  // 5. SAJ 3 blocos: "FFF.AA.NNNNNN-D" (apenas TJs SAJ reais!)
  const mSaj3 = /^(\d{3})\.(\d{2})\.(\d{5,6})-\d$/.exec(s);
  if (mSaj3 && SAJ_TRS.has(tr2)) {
    const orig4 = (tr2 === "26" && mSaj3[1] === "583") ? (origAtual === "0050" ? "0050" : "0100") : ("0" + mSaj3[1]);
    const aa = parseInt(mSaj3[2], 10);
    const ano4 = String(aa <= anoMax2 ? 2000 + aa : 1900 + aa);
    return montarCNJ(mSaj3[3], ano4, "8", tr2, orig4);
  }

  return null;
}
const RE_ROTULO_ANTEC = /\b(?:CERTIDAO\s+DE\s+ANTECEDENTES|FOLHA\s+DE\s+ANTECEDENTES|FAC|CAC|ANTECEDENTES\s+CRIMINAIS|CERTIDAO\s+DE\s+DISTRIBUICAO|CERTIDAO\s+CRIMINAL|CERTIDAO\s+DE\s+OBJETO\s+E\s+PE|PESQUISA\s+DE\s+PROCESSOS|SIVEC|SINIC|INFOSEG|RVC|FOLHA\s+CORRIDA|ROL\s+DE\s+CULPADOS|ATESTADO\s+DE\s+ANTECEDENTES|DISTRIBUICOES\s+CRIMINAIS)\b/;
const RE_CABECALHO_ANTEC = /\b(?:FOLHA\s+DE\s+ANTECEDENTES|CERTIDAO\s+DE\s+ANTECEDENTES|CERTIDAO\s+DE\s+DISTRIBUICAO\s+CRIMINAL|CERTIDAO\s+ESTADUAL\s+DE\s+DISTRIBUICOES|DISTRIBUICOES\s+CRIMINAIS|PESQUISA\s+DE\s+ANTECEDENTES|RELATORIO\s+DE\s+ANTECEDENTES|EXTRATO\s+DE\s+ANTECEDENTES|SISTEMA\s+DE\s+INFORMACOES\s+CRIMINAIS|SIVEC|SINIC|CERTIDAO\s+NEGATIVA\s+CRIMINAL|CERTIDAO\s+POSITIVA\s+CRIMINAL|CERTIDAO\s+DE\s+OBJETO\s+E\s+PE|FOLHA\s+CORRIDA|ROL\s+DE\s+CULPADOS)\b/;
function ehDocumentoAntecedentes(texto, rotulo) {
  if (rotulo && RE_ROTULO_ANTEC.test(sa(rotulo))) return true;
  if (texto) {
    const cab = sa(String(texto).slice(0, 600));
    const mAnt = RE_CABECALHO_ANTEC.exec(cab);
    if (mAnt) {
      const antes = cab.slice(Math.max(0, mAnt.index - 45), mAnt.index);
      const ehAtoProc = /\b(?:DESPACHO|DECISAO|SENTENCA|DENUNCIA|CARTA\s+PRECATORIA)\b/.test(cab)
        || /\b(?:JUNTE-SE|JUNTADA|REQUISITE|OFICIE|EXPECA-SE|SOLICITE|CONFORME)\b/.test(antes);
      if (!ehAtoProc) return true;
    }
  }
  return false;
}
const CTX_APENSO_FORTE = /APENSAD[OA]|APENSO\s+(?:A[O]?|D[OE]|N[OA]|OS?|AS?)|ENTRANHAD|UNIFICAD|PROCESSO\s+PRINCIPAL|AUTOS\s+PRINCIPAIS|PROCESSO\s+DE\s+ORIGEM|PROCESSO\s+ORIGINARI|ORIUND[OA]\s+D[OE]\s+(?:PROCESSO|AUTOS)|EXTRAID[OA]\s+D[OE]S?\s+(?:PROCESSO|AUTOS)|CARTA\s+PRECATORIA\s+(?:EXTRAIDA|ORIUNDA|REFERENTE)|DESMEMBRAD[OA]\s+D[OE]|CONEXAO\s+COM\s+(?:O\s+)?(?:PROCESSO|AUTOS)|REUNIAO\s+DOS?\s+(?:PROCESSOS?|AUTOS)|DISTRIBUID[OA]\s+POR\s+DEPENDENCIA/;
const CTX_APENSO_DIRETO = /APENS|ENTRANHAD|UNIFICAD|ASSOCIAD|VINCULAD|RELACIONAD|DEPENDEN|INCIDENT|REUNI(?:D|AO)|DESMEMBRA|CONEX|PROCESSO\s+PRINCIPAL|AUTOS\s+PRINCIPAIS|PRECATORI|ORIGEM|ORIGINARI|ORIUND|PROCESSO\s+REFERENCIA|EXTRAID[OA]|DERIVAD[OA]|CONVERTID[OA]/;
const CTX_APENSO_CLASSE = /EXECUCAO\s+PENAL|EXECUCAO\s+CRIMINAL|\bPEC\b|\bSEEU\b|INQUERITO(?:\s+POLICIAL)?|\bIPL\b|TERMO\s+CIRCUNSTANCIADO|\bTCO\b/;
const CTX_NAO_APENSO_JURIS = /JURISPRUDENCIA|EMENTA|PRECEDENTE|\bSTJ\b|\bSTF\b|\bRESP\b|\bARESP\b|\bAGRG\b|\bAGINT\b|\bEDCL\b|\bRHC\b|SUMULA|FOLHA\s+DE\s+ANTECEDENTES|CERTIDAO\s+DE\s+ANTECEDENTES|MAUS\s+ANTECEDENTES|REINCIDEN|OUTROS\s+PROCESSOS|OUTRAS\s+ACOES|OUTRO\s+FEITO|CONSTA\s+EM\s+DESFAVOR|DISTRIBUICOES\s+CRIMINAIS|CERTIDAO\s+DE\s+OBJETO\s+E\s+PE|CERTIDAO\s+CRIMINAL|CERTIDAO\s+DE\s+DISTRIBUICAO|SIVEC|SINIC|INFOSEG|BNMP|FOLHA\s+CORRIDA|HISTORICO\s+CRIMINAL|REGISTRA\s+OUTR|JA\s+RESPONDE|CUMPRIU\s+PENA\s+NO|CONDENACAO\s+ANTERIOR|PROCESSOS\s+EM\s+NOME/;
const CTX_NAO_APENSO = new RegExp(CTX_NAO_APENSO_JURIS.source + "|ACORDAO|RELATOR(?:A)?|JULGADO\\s+EM|\\bDJE\\b|\\bDJU\\b|ORGAO\\s+JULGADOR|TURMA\\s+RECURSAL|CAMARA\\s+CRIMINAL|VOTACAO\\s+UNANIME|PUBLICADO\\s+EM");
const CTX_NEGACAO_APENSO = /(?:NAO\s+(?:HA|EXISTE[M]?|CONSTA[M]?|SE\s+TRATA|E|SAO|FORAM?)\s+(?:PROCESSOS?\s+)?(?:APENS|CONEX|VINCUL|RELACION)|INDEFIRO\s+O\s+APENSAMENTO|DEIXO\s+DE\s+(?:APENSAR|RECONHECER\s+A\s+CONEXAO)|SEM\s+APENS|DESAPENSAD|NAO\s+APENSAD|NAO\s+CONEXO|NAO\s+VINCULAD|NAO\s+RELACIONAD)/;
const PESO_TIPO_APENSO = { apenso: 6, origem: 6, precatória: 5, execução: 5, incidente: 4, desmembrado: 4, 'inquérito/TC': 3, relacionado: 1 };
function digitosCNJ(m) { return m.slice(1, 7).join(""); }
function analisarApensos(texto, principal, opts) {
  opts = opts || {};
  if (ehDocumentoAntecedentes(texto, opts.rotulo)) return [];
  const t = String(texto || "").replace(/\s+/g, " ");
  const prin = String(principal || "").replace(/\D/g, "");
  const anoPrin = prin.length === 20 ? (parseInt(prin.slice(9, 13), 10) || 0) : 0;
  const anoDeNum = (numStr) => {
    const s = String(numStr || "").trim();
    const d = s.replace(/\D/g, "");
    if (d.length === 20) return parseInt(d.slice(9, 13), 10) || 0;
    const mA = /(?:^|\.)((?:19|20)\d{2})\./.exec(s);
    if (mA) return parseInt(mA[1], 10) || 0;
    const mSaj = /^\d{3,4}\.(\d{2})\.\d{5,6}-\d$/.exec(s);
    if (mSaj) { const aa = parseInt(mSaj[1], 10); return aa <= ((new Date().getFullYear() + 1) % 100) ? 2000 + aa : 1900 + aa; }
    return 0;
  };
  const achados = new Map();
  const salvar = (num, tipo, confirmado, origemCapa, trecho) => {
    const ant = achados.get(num);
    if (!ant) {
      achados.set(num, { numero: num, tipo, vezes: 1, confirmado: !!confirmado, origemCapa: !!origemCapa, trecho: trecho || "" });
      return;
    }
    ant.vezes++;
    const eraCapa = !!ant.origemCapa;
    if (confirmado) ant.confirmado = true;
    if (origemCapa) ant.origemCapa = true;
    if ((PESO_TIPO_APENSO[tipo] || 0) > (PESO_TIPO_APENSO[ant.tipo] || 0)) ant.tipo = tipo;
    if (trecho && (!ant.trecho || (origemCapa && !eraCapa))) ant.trecho = trecho;
  };
  const ehMesmoProcesso = (rawNum, cnjConv) => {
    if (!prin) return false;
    if (cnjConv && cnjConv.replace(/\D/g, "") === prin) return true;
    const dRaw = String(rawNum || "").replace(/\D/g, "");
    if (!dRaw) return false;
    if (dRaw === prin) return true;
    if (dRaw.length === 13 && dRaw === prin.slice(0, 13)) return true;
    return false;
  };
  const reg = (num, i, notaConv) => {
    const ctxAmplo = sa(t.slice(Math.max(0, i - 160), i + 100));
    if (CTX_NEGACAO_APENSO.test(ctxAmplo)) return;
    const ctx = sa(t.slice(Math.max(0, i - 90), i + 55));
    const ctxAntes = sa(t.slice(Math.max(0, i - 45), i));
    const ehOrigemExplicita = /PROCESSO\s+DE\s+ORIGEM|PROCESSO\s+ORIGINARI|PROCESSO\s+PRINCIPAL|AUTOS\s+PRINCIPAIS|AUTOS\s+ORIGINARI/.test(ctx);
    const ehForte = CTX_APENSO_FORTE.test(ctx);
    // Para apenso/origem explícitos, avalia bloqueio apenas na mesma frase (não bloqueia por "Junte-se folha de antecedentes." da frase anterior)
    const ctxBloq = ehForte ? sa(antesMesmaFrase(t, i, 160) + t.slice(i, i + 100)) : ctxAmplo;
    // Em acórdãos de 2º grau, "Processo de Origem: ..." é legítimo mesmo próximo a "Acórdão/Relator/Câmara Criminal"
    if (ehOrigemExplicita ? CTX_NAO_APENSO_JURIS.test(ctxBloq) : CTX_NAO_APENSO.test(ctxBloq)) return;
    const ehDireto = ehForte || CTX_APENSO_DIRETO.test(ctx);
    const ehClasseColada = !ehDireto && CTX_APENSO_CLASSE.test(ctxAntes);
    if (!ehDireto && !ehClasseColada) return;
    const ehOrigemCtx = ehOrigemExplicita || /ORIGEM|ORIGINARI|ORIUND|EXTRAID[OA]\s+D[OE]S?\s+(?:PROCESSO|AUTOS)/.test(ctx);
    const tipo = /APENS|ENTRANHAD|UNIFICAD/.test(ctx) ? "apenso" : ehOrigemCtx ? "origem" : /PRECATORI/.test(ctx) ? "precatória" : /INCIDENT/.test(ctx) ? "incidente" : /EXECUCAO\s+PENAL|EXECUCAO\s+CRIMINAL|\bPEC\b|\bSEEU\b/.test(ctx) ? "execução" : /INQUERITO|\bIPL\b|TERMO\s+CIRCUNSTANCIADO|\bTCO\b/.test(ctx) ? "inquérito/TC" : /DESMEMBRA/.test(ctx) ? "desmembrado" : "relacionado";
    // Trava cronológica: processo principal/de origem não pode ser de ano posterior; precatória/execução colada antes do CNJ não pode ser de ano anterior
    const anoCand = anoDeNum(num);
    if (anoPrin && anoCand) {
      if (tipo === "origem" && anoCand > anoPrin) return;
      const coladoDeriv = (tipo === "precatória" && /PRECATORI/.test(ctxAntes)) || (tipo === "execução" && /EXECUCAO\s+(?:PENAL|CRIMINAL)|\bPEC\b|\bSEEU\b/.test(ctxAntes));
      if (coladoDeriv && anoCand < anoPrin) return;
    }
    const confirmado = ehForte || (ehDireto && /^(?:apenso|origem|precatória|desmembrado)$/.test(tipo));
    const trechoBase = t.slice(Math.max(0, i - 55), i + 55).trim();
    const trecho = notaConv ? `${trechoBase} (${notaConv})` : trechoBase;
    salvar(num, tipo, confirmado, false, trecho);
  };
  let m;
  RE_CNJ.lastIndex = 0;
  while ((m = RE_CNJ.exec(t))) {
    const d = digitosCNJ(m);
    if (!validarCNJLocal(d)) continue;
    if (d === prin) continue;
    reg(`${d.slice(0, 7)}-${d.slice(7, 9)}.${d.slice(9, 13)}.${d[13]}.${d.slice(14, 16)}.${d.slice(16)}`, m.index);
  }
  RE_SAJ_ANTIGO.lastIndex = 0;
  while ((m = RE_SAJ_ANTIGO.exec(t))) {
    const cnjConv = converterAntigoParaCnj(m[1], prin);
    if (ehMesmoProcesso(m[1], cnjConv)) continue;
    reg(cnjConv || m[1], m.index, cnjConv ? `convertido de ${m[1]}` : "");
  }
  // Números antigos / estaduais ou CNJ curto após gatilho explícito de apenso/origem (exige PROCESSO/AUTOS/FEITO antes de sequência pura \d{10,16} para evitar CPFs/protocolos!)
  const RE_APENSO_ESTADUAL = /\b(APENSAD[OA]|APENSO|ENTRANHAD[OA]|UNIFICAD[OA]|REUNID[OA]|DESMEMBRAD[OA]|VINCULAD[OA]|ORIUND[OA]|EXTRAID[OA]|PROCESSO\s+PRINCIPAL|PROCESSO\s+DE\s+ORIGEM)\s+(?:A[OE]S?\s+|D[OE]S?\s+|N[OA]S?\s+)?(?:(?:O|OS|A|AS)\s+)?(?:(PROCESSO|AUTOS|FEITO)\s*)?(?:N\.?[ºO°]?\.?\s*)?[:\-–]?\s*(\d{3}\.\d{2}\.\d{4}\.\d{5,6}-\d|\d{4}\.\d{2,3}\.\d{5,6}-\d|\d{3}\.\d{2}\.\d{5,6}-\d|\d{7}-\d{2}\.\d{4}|\d{10,16})(?!\d|\.\d|-\d)/gi;
  while ((m = RE_APENSO_ESTADUAL.exec(t))) {
    const temPalavraProc = !!m[2] || /PROCESSO/i.test(m[1]);
    const rawNum = m[3];
    if (/^\d{10,16}$/.test(rawNum) && !temPalavraProc) continue;
    const dig = rawNum.replace(/\D/g, "");
    if (!dig || dig.length >= 20 || /^(\d)\1{7,}$/.test(dig)) continue;
    const cnjConv = converterAntigoParaCnj(rawNum, prin);
    if (ehMesmoProcesso(rawNum, cnjConv)) continue;
    const numFinal = cnjConv || rawNum;
    const digFinal = numFinal.replace(/\D/g, "");
    // Se já capturado como CNJ completo com esses dígitos, não duplica
    let jaEmCnj = false;
    for (const k of achados.keys()) {
      const kDig = k.replace(/\D/g, "");
      if (kDig === digFinal || (dig.length >= 10 && kDig.includes(dig))) { jaEmCnj = true; break; }
    }
    if (jaEmCnj) continue;
    const idxNum = m.index + m[0].lastIndexOf(rawNum);
    const ctxAmplo = sa(t.slice(Math.max(0, m.index - 120), idxNum + rawNum.length + 80));
    const gat = sa(m[1]);
    const ehOrigEst = /PRINCIPAL|ORIGEM|ORIUND|EXTRAID/.test(gat);
    if ((ehOrigEst ? CTX_NAO_APENSO_JURIS.test(ctxAmplo) : CTX_NAO_APENSO.test(ctxAmplo)) || CTX_NEGACAO_APENSO.test(ctxAmplo)) continue;
    const tipoEst = /APENS|ENTRANH|UNIFIC/.test(gat) ? "apenso" : ehOrigEst ? "origem" : /DESMEMBR/.test(gat) ? "desmembrado" : "relacionado";
    const anoCand = anoDeNum(numFinal);
    if (anoPrin && anoCand && tipoEst === "origem" && anoCand > anoPrin) continue;
    const trechoBase = t.slice(Math.max(0, m.index - 20), idxNum + rawNum.length + 35).trim();
    const trechoEst = cnjConv ? `${trechoBase} (convertido de ${rawNum})` : trechoBase;
    salvar(numFinal, tipoEst, true, false, trechoEst);
  }
  // Seções estruturadas da CAPA (e-SAJ "Apensos, Entranhados e Unificados", "Incidentes...", PJe "Processos associados", eproc "Processos relacionados")
  // Só roda em texto de capa (opts.ehCapa) para evitar que a palavra "Apensos" num PDF/FAC arraste dezenas de CNJs!
  if (opts.ehCapa) {
    const SEC = /(Apensos,? Entranhados e Unificados|Processos? Apensad[oa]s?|Incidentes,? a[çc][õo]es incidentais[^.\n]{0,60}|Incidentes e A[çc][õo]es Incidentais|Cartas? Precat[óo]rias? Expedidas?|Processos? de Origem|Processos? Origin[áa]rios?|Processos? Associad[oa]s|Processos? Relacionad[oa]s|Processos? Vinculad[oa]s|Processo Refer[êe]ncia|Depend[êe]ncias?\s*\/\s*Apensos?)/gi;
    const FIM = /(Dados do Processo|Outros N[úu]meros|Assunto\s*:|Classe\s*:|Juiz\s*:|Foro\s*:|Vara\s*:|Valor da A[çc][ãa]o|[ÚU]ltimas Movimenta[çc][õo]es|Todas as Movimenta[çc][õo]es|Partes do Processo|Partes e Representantes|Movimenta[çc][õo]es|Peti[çc][õo]es|Audi[êe]ncias|Hist[óo]rico de Classes|Polo Ativo|Polo Passivo|Exibir movimenta)/i;
    const SEC_VAZIA = /\b(?:NAO\s+HA|NENHUM|SEM\s+(?:APENS|INCIDENT|PROCESS|REGISTR)|NAO\s+EXISTE|NAO\s+CONSTA)\b/;
    const re2 = new RegExp(RE_CNJ.source, "g");
    let s;
    while ((s = SEC.exec(t))) {
      const bloco = t.slice(s.index + s[0].length, s.index + s[0].length + 1500);
      const f = bloco.search(FIM);
      const corpo = f >= 0 ? bloco.slice(0, f) : bloco;
      const primeiroCnjIdx = corpo.search(/\d{7}-?\d{2}\.?\d{4}\.?\d\.?\d{2}\.?\d{4}/);
      if (primeiroCnjIdx < 0) continue;
      if (SEC_VAZIA.test(sa(corpo.slice(0, Math.min(140, primeiroCnjIdx))))) continue;
      const tipo = /INCIDENT/.test(sa(s[0])) ? "incidente" : /PRECATORI/.test(sa(s[0])) ? "precatória" : /ORIGEM|ORIGINARI/.test(sa(s[0])) ? "origem" : /APENS|ENTRANH|UNIFIC/.test(sa(s[0])) ? "apenso" : "relacionado";
      const trechoCapa = `Capa: ${s[0].trim().slice(0, 48)}`;
      let c;
      re2.lastIndex = 0;
      while ((c = re2.exec(corpo))) {
        const d = digitosCNJ(c);
        if (!validarCNJLocal(d) || d === prin) continue;
        const num = `${d.slice(0, 7)}-${d.slice(7, 9)}.${d.slice(9, 13)}.${d[13]}.${d.slice(14, 16)}.${d.slice(16)}`;
        salvar(num, tipo, true, true, trechoCapa);
      }
    }
  }
  return [...achados.values()].sort((a, b) => (Number(b.origemCapa) - Number(a.origemCapa)) || (Number(b.confirmado) - Number(a.confirmado)) || (b.vezes - a.vezes));
}
function validarCNJLocal(d) {
  if (d.length !== 20) return false;
  const j = Number(d[13]);
  const ano = Number(d.slice(9, 13));
  if (j < 1 || j > 9 || ano < 1970 || ano > ANO_MAX_CNJ) return false;
  const s = d.slice(0, 7) + d.slice(9) + d.slice(7, 9);
  let r = 0;
  for (const c of s) r = (r * 10 + Number(c)) % 97;
  return r === 1;
}
// Formato de saída do Velvet: "NNNNNNN-NN/AAAA"
function ufDoCnj(cnj) { const m = String(cnj).match(/\d{7}-\d{2}\.\d{4}\.(\d)\.(\d{2})/); return m && m[1] === "8" ? UF_TR[m[2]] || null : null; }
function cnjCurto(cnj) { const m = String(cnj).match(/^(\d{7})-(\d{2})\.(\d{4})/); return m ? `${m[1]}-${m[2]}/${m[3]}` : cnj; }

// ---------- escopo: só o que é do processo atual (v3.1) ----------
// Anexos de TJ/JusPro citam outros processos (reincidência, maus antecedentes, "responde a outra ação penal",
// certidões e relatórios com vários processos). Esses trechos não podem virar motivo, situação ou vara do processo atual.
const RE_GATILHO_OUTRO = /\bREINCIDEN|MAUS\s+ANTECEDENTES|ANTECEDENTES\s+(?:CRIMINAIS|CRIMINAL)|\bOSTENTA\b|CONDENAC(?:AO|OES)\s+(?:ANTERIOR|DEFINITIVA|TRANSITADA|PRETERITA)|JA\s+(?:FOI|FORA|HAVIA\s+SIDO)\s+CONDENAD|OUTR[OA]S?\s+(?:PROCESSOS?|ACAO|ACOES|FEITOS?|INQUERITOS?|EXECUC|CONDENAC|DELITOS?|CRIMES?)|RESPONDE[MR]?\s+(?:(?:TAMBEM|AINDA)\s+)?(?:A|AO|AOS|POR)\s+(?:OUTR|PROCESSO|ACAO|ACOES|INQUERITO|EXECUC|DIVERSOS|VARIOS)|FOLHA\s+(?:DE\s+ANTECEDENTES|CORRIDA)|CERTIDAO\s+DE\s+ANTECEDENTES|\bFAC\b|EXECUCAO\s+(?:PENAL|CRIMINAL)\s+N|EM\s+CUMPRIMENTO\s+DE\s+PENA|EGRESSO|PRESO\s+POR\s+OUTRO/;
// frase com decisão/imputação deste processo não é apagada só por citar antecedentes ("condeno o réu, reincidente, ...")
const RE_DESTE_PROCESSO = /\b(?:CONDENO|ABSOLVO|JULGO\s+(?:PROCEDENTE|IMPROCEDENTE|EXTINTA|EXTINTO)|DECLARO\s+EXTINTA|DETERMINO\s+O\s+ARQUIVAMENTO|HOMOLOGO|RECEBO\s+A\s+DENUNCIA|PRONUNCIO|COMO\s+INCURS|DENUNCIAD[OA]\s+COMO|OFERECE\s+DENUNCIA)\b/;
const RE_NEGA_OUTRO = /\b(?:NAO|NEM|SEM)\s+(?:(?:E|SER|HA|POSSUI|OSTENTA|REGISTRA|CONSTA[M]?|TEM|EXISTE[M]?)\s+)?(?:REINCIDEN|MAUS\s+ANTECEDENTES|ANTECEDENTES|OUTR[OA]S?\s+PROCESS|CONDENAC)|PRIMARI[OA]\b|BONS\s+ANTECEDENTES/;
function numerosNoTexto(t) {
  const out = [];
  const re1 = new RegExp(RE_CNJ.source, "g");
  let m;
  while ((m = re1.exec(t))) { const d = digitosCNJ(m); if (validarCNJLocal(d)) out.push({ i: m.index, f: m.index + m[0].length, d }); }
  const re2 = new RegExp(RE_SAJ_ANTIGO.source, "g");
  while ((m = re2.exec(t))) { if (!out.some((x) => m.index >= x.i && m.index < x.f)) out.push({ i: m.index, f: m.index + m[0].length, d: m[1].replace(/\D/g, ""), antigo: true }); }
  return out.sort((a, b) => a.i - b.i);
}
function mesmoNumero(d, prin) {
  if (!prin || !d) return false;
  if (d === prin) return true;
  if (d.length === 20 && prin.length === 20) return false;
  // número antigo do e-SAJ x CNJ: exige sequencial de >= 4 dígitos ou fim exato de 5-7 dígitos (evita falso positivo com seq "12" + ano "20")
  const seq7 = prin.slice(0, 7);
  const seq = seq7.replace(/^0+/, "");
  const ano = prin.slice(9, 13);
  const ano2 = ano.slice(2);
  if (!seq) return false;
  const bateAno = d.includes(ano) || (d.length >= 10 && d.slice(3, 6).includes(ano2));
  if (!bateAno) return false;
  if (seq.length >= 4) return d.includes(seq);
  const seqPad5 = seq.padStart(5, "0");
  const dSemDv = d.length > 6 ? d.slice(0, -1) : d;
  return dSemDv.endsWith(seqPad5) || d.includes(seq7);
}
// Frases do texto (PDF sem pontuação vira janelas de até ~600 caracteres)
function frases(t) {
  const out = [];
  const re = /(?<!\b(?:FLS?|fls?|N|n|Nº|nº|ART|art|Art|ARTS|arts|INC|inc|PAR|par|DR|Dr|DRA|Dra|SR|Sr|SRA|Sra|EXA|Exa|V|v|P|p|C|c|PROC|Proc|proc))[.;!?](?=\s+[A-ZÀ-Ú"“(\-•])|\n\s*\n/g;
  let ini = 0, m;
  const push = (a, b) => {
    for (let x = a; x < b; x += 600) out.push([x, Math.min(b, x + 600)]);
  };
  while ((m = re.exec(t))) { push(ini, m.index + 1); ini = m.index + 1; }
  if (ini < t.length) push(ini, t.length);
  return out;
}
const RE_CABECALHO_ANTEC_LINHA = new RegExp("(?:^|\\n)[^A-Z\\n]{0,12}(?:" + RE_CABECALHO_ANTEC.source.replace(/^\\b/, "") + ")");
function escopoDoProcesso(texto, principal, opts) {
  opts = opts || {};
  const t = String(texto || "");
  const prin = String(principal || "").replace(/\D/g, "");
  const nums = numerosNoTexto(t);
  const outrosNums = nums.filter((n) => !mesmoNumero(n.d, prin));
  const temPrin = nums.some((n) => mesmoNumero(n.d, prin));
  const distintosOutros = new Set(outrosNums.map((n) => n.d)).size;
  // certidão/folha de antecedentes de verdade: pelo rótulo ou pelo cabeçalho (início do documento), não por citação no meio do texto
  const antecedentes = !!((opts.rotulo && RE_ROTULO_ANTEC.test(sa(opts.rotulo))) || RE_CABECALHO_ANTEC_LINHA.test(sa(t.slice(0, 600))));
  const ranges = [];              // trechos apagados [ini, fim, numero|null]
  let modo = "frases";
  // 1) Documento-lista (certidão de antecedentes, relatório com vários processos): só os blocos do processo atual
  if (antecedentes || distintosOutros >= 3) {
    modo = "blocos";
    if (!prin || !temPrin) {
      if (antecedentes || prin) ranges.push([0, t.length, null]);
      else modo = "frases";        // sem número do processo atual: cai no modo frase a frase
    } else {
      let fimUltimo = 0;
      for (let k = 0; k < nums.length; k++) {
        const n = nums[k];
        if (!mesmoNumero(n.d, prin)) continue;
        // o bloco do processo atual vai do número dele até o próximo número de outro processo
        const ini = Math.max(fimUltimo, (t.lastIndexOf("\n", n.i) + 1) || n.i);
        const prox = nums.slice(k + 1).find((x) => !mesmoNumero(x.d, prin));
        let fim = prox ? prox.i : t.length;
        // recua até o começo da linha/frase do próximo número (ex.: "Processo 0001...")
        if (prox) { const corte = Math.max(t.lastIndexOf("\n", prox.i), t.lastIndexOf(". ", prox.i)); if (corte > n.f) fim = corte + 1; }
        if (ini > fimUltimo) ranges.push([fimUltimo, ini, null]);
        fimUltimo = Math.max(fimUltimo, fim);
      }
      if (fimUltimo < t.length) ranges.push([fimUltimo, t.length, null]);
    }
  }
  // 2) Frase a frase: trecho que fala de outro processo (número diferente ou gatilho de antecedentes) sai da análise
  if (modo === "frases") {
    const u = sa(t);
    for (const [a, b] of frases(t)) {
      const fu = u.slice(a, b);
      const numOutro = outrosNums.find((n) => n.i >= a && n.i < b);
      const numPrin = nums.find((n) => n.i >= a && n.i < b && mesmoNumero(n.d, prin));
      const gatilho = RE_GATILHO_OUTRO.test(fu) && !RE_NEGA_OUTRO.test(fu) && !RE_DESTE_PROCESSO.test(fu);
      // número do inquérito/termo/flagrante do próprio caso junto da imputação ("incurso no art. ..., autos do IP nº ...") não apaga a frase
      const doMesmoCaso = numOutro && RE_DESTE_PROCESSO.test(fu) && /INQUERITO|\bIPL?\b|TERMO\s+CIRCUNSTANCIADO|\bTCO?\b|FLAGRANTE|APENS|AUTOS\s+PRINCIPAIS|ORIGEM/.test(fu) && !RE_GATILHO_OUTRO.test(fu);
      if ((numOutro && !numPrin && !doMesmoCaso) || (gatilho && !numPrin)) ranges.push([a, b, numOutro ? numOutro.d : null]);
    }
  }
  // monta o texto do escopo (mesmo tamanho: posições continuam valendo) e o que ficou de fora
  const chars = t.split("");
  const outros = new Map();
  for (const [a, b, d] of ranges) {
    for (let x = a; x < b; x++) if (chars[x] !== "\n") chars[x] = " ";
    // crimes citados no trecho apagado, separados por número de processo (só para informar, nunca para o motivo)
    const trecho = t.slice(a, b);
    const nn = numerosNoTexto(trecho).filter((n) => !mesmoNumero(n.d, prin));
    const pedacos = nn.length ? nn.map((n, k) => [n.d, trecho.slice(k === 0 ? 0 : n.i, k + 1 < nn.length ? nn[k + 1].i : trecho.length)]) : [[d || "", trecho]];
    for (const [k, pd] of pedacos) {
      const mot = analisarMotivos(pd);
      if (!mot.motivo) continue;
      if (!outros.has(k)) outros.set(k, { numero: k ? (k.length === 20 ? `${k.slice(0, 7)}-${k.slice(7, 9)}.${k.slice(9, 13)}.${k[13]}.${k.slice(14, 16)}.${k.slice(16)}` : k) : null, crimes: [] });
      if (!outros.get(k).crimes.includes(mot.motivo)) outros.get(k).crimes.push(mot.motivo);
    }
  }
  return {
    texto: chars.join(""), modo, antecedentes, temPrincipal: temPrin, apagou: ranges.length > 0,
    tudoFora: ranges.some(([a, b]) => a === 0 && b === t.length),
    outros: [...outros.values()].filter((o) => o.crimes.length)
  };
}

// ---------- motivo pelo assunto/título do TJ (regras do Velvet) ----------
const ASSUNTO_TJ = {
  "TRAFICO DE DROGAS E CONDUTAS AFINS": "tráfico de entorpecente", "TRAFICO DE DROGAS": "tráfico de entorpecente",
  "LESAO CORPORAL CULPOSA NA DIRECAO DE VEICULO": "lesão corporal culposa na direção de veículo automotor",
  "FURTO QUALIFICADO": "furto qualificado", "CRIMES CONTRA A FLORA": "crime contra a flora",
  "PERTURBACAO DO TRABALHO OU DO SOSSEGO ALHEIOS": "perturbar alguém, o trabalho ou o sossego alheios", "PERTURBACAO DO TRABALHO OU SOSSEGO ALHEIOS": "perturbar alguém, o trabalho ou o sossego alheios",
  // e-SAJ do MS: o assunto vem só com a última folha da árvore ("Lesão Corporal > Leve" -> "Leve")
  "LEVE": "lesão corporal", "GRAVE": "lesão corporal grave", "GRAVISSIMA": "lesão corporal gravíssima",
};
function crimesPorNome(txt) {
  const nomes = [];
  for (const parte of txt.split(/\s*[,;]\s*|\s+-\s+|\s+\/\s+/)) {
    const p = semAcento(parte.replace(/\(\d+\)/g, "")).trim();
    if (!p) continue;
    if (ASSUNTO_TJ[p.toUpperCase()]) { nomes.push(ASSUNTO_TJ[p.toUpperCase()]); continue; }
    if (/VIOLENCIA DOMESTICA/.test(p) && /MULHER/.test(p)) { nomes.push(VDFM); continue; }
    const c = CRIMES.concat(CRIMES_RASC).find((x) => x.nome && !String(x.nome).startsWith("(") && semAcento(String(x.nome)).trim() === p);
    if (c) nomes.push(String(c.nome).trim());
  }
  const u = [...new Set(nomes)];
  if (!u.length) return null;
  return u.length === 1 ? u[0] : u.slice(0, -1).join(", ") + " e " + u[u.length - 1];
}
function crimesDoTitulo(txt, alertas) {
  // layout em colunas pode jogar texto entre "(Art." e o número: "(Art. Violência Dom. e Fam.mul 140)"
  const t = txt.replace(/\bart\s*\./gi, "art.").replace(/\s+/g, " ").replace(/\(\s*art\.\s*[^()\d]{2,60}?\s(\d+)/gi, "(art. $1");
  const re = /\bart\.?\s*(\d+)\s*[º°]?(?:\s*[,\-]\s*§\s*(\d+)\s*[º°]?)?/gi;
  const refs = [];
  let m;
  while ((m = re.exec(t))) {
    const depois = t.slice(m.index + m[0].length, m.index + m[0].length + 60).split(/\bart\./i)[0];
    const lm = depois.match(/^[^()]*?Lei\s*(?:n\s*[º°]\s*)?[^()\d]{0,40}?(\d{1,2}\.?\d{3})\s*\//i);
    const lei = lm ? lm[1].replace(".", "") : "2848";
    refs.push({ lei, art: parseInt(m[1], 10), par: m[2] ? parseInt(m[2], 10) : null });
  }
  if (!refs.length) return null;
  const temLmp = refs.some((r) => r.lei === "11340");
  // Com Maria da Penha no título, as lesões do art. 129 entram como violência doméstica (não repete).
  const usar = refs.filter((r) => !(temLmp && r.lei === "2848" && r.art === 129));
  const txts = usar.map((r) => `ART ${r.art}${r.par ? ` PAR ${r.par}` : ""} ${r.lei === "2848" ? "CP" : "LEI " + r.lei}`);
  return descrever(txts, alertas);
}
function crimeDaSentenca(txt, alertas) {
  const s = String(txt || "");
  // Captura todas as cláusulas de capitulação do dispositivo (inclusive múltiplos crimes e leis especiais como Lei 11.343/06, 10.826/03, CTB)
  const reCap = /(?:incurs[oa]s?\s+n[oa]s?\s+(?:penas\s+d[oa]s?\s+|san[çc][õo]es\s+d[oa]s?\s+)?|pela\s+pr[áa]tica\s+d[oa]s?\s+(?:crimes?|delitos?|infra[çc][õo]es?)\s+(?:previst[oa]s?\s+n[oa]s?\s+|d[oa]s?\s+)?|como\s+incurs[oa]s?\s+n[oa]s?\s+)(?:artigos?|arts?\.?)(?:[^.;]|\.(?=\s*\d|\s*[IVX]{1,4}\b|[^\s])){1,280}/gi;
  const trechos = [];
  let mc;
  while ((mc = reCap.exec(s))) trechos.push(mc[0]);
  if (trechos.length) {
    const motDisp = analisarMotivos(trechos.join(". "));
    if (motDisp && motDisp.motivo) {
      if (Array.isArray(alertas)) {
        for (const a of motDisp.artigos || []) {
          for (const al of a.alertas || []) if (!alertas.includes(al)) alertas.push(al);
        }
      }
      return motDisp.motivo;
    }
  }
  const m = s.match(/incurs[oa]s?\s+n[oa]s?\s+(?:artigos?|arts?\.)\s*([\s\S]{1,160}?)\s+(?:ambos\s+|todos\s+)?d[oa]\s+(?:Código Penal|CP)\b/i);
  if (!m) return null;
  const motFb = analisarMotivos("como incurso no art. " + m[1] + " do CP");
  return (motFb && motFb.motivo) || null;
}

// Assunto que é só categoria ("Crimes contra o Patrimônio") não serve de motivo: dá lugar ao artigo do texto
const RE_ASSUNTO_CATEGORIA = /^(?:D[OA]S?\s+)?(?:CRIMES?|DELITOS?|INFRACOES?|CONTRAVENCOES?)\s+(?:CONTRA|PREVISTOS?|DE\s+(?:PERIGO|TRANSITO)$|PRATICADOS?|EM\s+ESPECIE|DA\s+LEI)|^(?:DIREITO|PROCESSO)\s+PENAL|^LEGISLACAO|^LEIS?\s+(?:PENAIS\s+)?(?:EXTRAVAGANTES?|ESPECIAIS?)|^CRIMES?\s+(?:HEDIONDOS?|AMBIENTAIS)$|^(?:CRIME|CRIMES)$|^OUTROS$|^ACAO\s+PENAL/;
function assuntoDaCapa(texto) {
  const m = String(texto || "").match(/(?:^|\n|\t|\|)\s*Assuntos?(?:\s+Principal)?\s*[:\t\n|]+\s*([^\n\t|]{3,160})/i);
  return m ? m[1].replace(/\s+/g, " ").trim() : null;
}
function motivoDoAssunto(assunto) {
  if (!assunto) return { motivo: null, categoria: false, assunto: null };
  // árvore "Crimes contra o Patrimônio > Roubo": vale a folha
  const folhas = assunto.split(/\s*(?:>|»|\/)\s*/).filter(Boolean);
  const folha = folhas[folhas.length - 1];
  const u = sa(folha).trim();
  if (RE_ASSUNTO_CATEGORIA.test(u)) return { motivo: null, categoria: true, assunto };
  const al = [];
  let m = /\bart/i.test(folha) ? crimesDoTitulo(folha, al) : crimesPorNome(folha);
  let aproximado = false;
  if (!m) {
    // "Roubo Majorado", "Furto Tentado", "Estelionato Simples": tira o qualificador e tenta de novo
    const tent = /\bTENTAD[OA]\b/.test(u);
    const base = folha.replace(/\s+(?:majorad[oa]|circunstanciad[oa]|agravad[oa]|simples|tentad[oa]|consumad[oa]|privilegiad[oa])\b/gi, "").trim();
    if (base && base !== folha) { const m2 = crimesPorNome(base); if (m2) { m = (tent ? "tentativa de " : "") + m2; aproximado = true; } }
  }
  return { motivo: m || null, categoria: false, assunto, aproximado };
}
// Tipo do documento (peso do motivo): sentença/acórdão > denúncia > decisão > outros
function tipoDoDocumento(u, decisoes, rotulo) {
  const r = sa(rotulo || "");
  if (/SENTENCA|ACORDAO/.test(r) || decisoes.some((d) => /condena|absolvi/.test(d.tipo)) || /\b(?:CONDENO|ABSOLVO|JULGO (?:PROCEDENTE|IMPROCEDENTE))\b/.test(u)) return "sentença";
  if (/DENUNCIA|QUEIXA/.test(r) || /OFERECE[R]?\s+(?:A\s+PRESENTE\s+)?DENUNCIA|VEM\s+(?:PERANTE\s+V\.?\s*EXA\.?\s+)?OFERECER\s+DENUNCIA|DENUNCIA\s+CONTRA/.test(u.slice(0, 4000))) return "denúncia";
  if (/RECEBO\s+A\s+DENUNCIA|PRONUNCIO|DESCLASSIFIC/.test(u)) return "decisão";
  return "documento";
}
const PESO_DOC = { "sentença": 6, "denúncia": 4, "decisão": 3, "assunto": 2, "documento": 1 };
function analisar(texto, opts) {
  opts = opts || {};
  const esc = escopoDoProcesso(texto, opts.processo, opts);
  const tEsc = esc.texto;
  const mot = esc.tudoFora ? { artigos: [], motivo: null, alertas: [] } : analisarMotivos(tEsc);
  const dec = esc.tudoFora ? { decisoes: [], alertas: [], data: null } : analisarDecisoes(tEsc, opts.data);
  const jz = esc.tudoFora ? { juizos: [], principal: null, naturezaLeve: false } : analisarJuizo(tEsc);
  const ap = analisarApensos(texto, opts.processo, opts);
  const u = sa(tEsc);
  const tipoDoc = tipoDoDocumento(u, dec.decisoes, opts.rotulo);
  // sentença: a capitulação da condenação ("como incurso no art. ...") no último dispositivo real é o motivo mais seguro (pega desclassificação)
  let motivo = mot.motivo;
  if (tipoDoc === "sentença") {
    const alS = [];
    const dispMarks = [...tEsc.matchAll(/\b(?:ANTE O EXPOSTO|ISTO POSTO|ISSO POSTO|PELO EXPOSTO|POR TODO O EXPOSTO|EM FACE DO EXPOSTO|DIANTE DO EXPOSTO|POSTO ISSO|DISPOSITIVO\s*:|EX POSITIS)\b/gi)];
    let dispPos = 0;
    if (dispMarks.length) {
      const RE_DEC_S = /\b(?:CONDENO|ABSOLVO|JULGO|INCURS|PROCEDENTE|IMPROCEDENTE|CONDENAR|ABSOLVER)\b/i;
      for (let i = dispMarks.length - 1; i >= 0; i--) {
        const idx = dispMarks[i].index;
        if (tEsc.length - idx >= 25 && RE_DEC_S.test(tEsc.slice(idx))) {
          dispPos = idx;
          break;
        }
      }
      if (!dispPos) dispPos = dispMarks[dispMarks.length - 1].index;
    }
    const disp = tEsc.slice(dispPos);
    const ms = crimeDaSentenca(disp.replace(/\s+/g, " "), alS) || null;
    if (ms) motivo = ms;
  }
  const alertas = [].concat(mot.alertas, dec.alertas, ...mot.artigos.map((a) => a.alertas));
  if (esc.tudoFora) alertas.push(esc.antecedentes ? "Certidão/folha de antecedentes sem o processo atual: os crimes dela são de outros processos e ficaram fora do motivo e da situação." : "Anexo com vários processos e nenhum é o atual: ficou fora do motivo e da situação.");
  else if (esc.outros.length) alertas.push("Os anexos citam outros processos (antecedentes, reincidência, outras ações): os crimes deles ficaram fora do motivo. Veja \"Outros processos citados\".");
  return {
    motivo, artigos: mot.artigos, decisoes: dec.decisoes, data: dec.data, tipoDoc, peso: motivo ? (PESO_DOC[tipoDoc] || 1) : 0,
    juizos: jz.juizos, juizo: jz.principal, naturezaLeve: jz.naturezaLeve, apensos: ap,
    outrosProcessos: esc.outros, escopo: { modo: esc.modo, apagou: esc.apagou, tudoFora: esc.tudoFora },
    alertas: [...new Set(alertas)]
  };
}
root.Escrivao = { artigoPor, escopoDoProcesso, assuntoDaCapa, motivoDoAssunto, analisar, analisarMotivos, analisarDecisoes, analisarJuizo, analisarApensos, converterAntigoParaCnj, ehDocumentoAntecedentes, extrairArtigos, descrever, cnjCurto, ufDoCnj, VERSAO_MOTOR: '3.1' };
root.Velvet = root.Escrivao;   // mesmo motor, nome novo (Velvet 3.1)
if (typeof module !== 'undefined' && module.exports) module.exports = root.Escrivao;
})(typeof self !== 'undefined' ? self : globalThis);

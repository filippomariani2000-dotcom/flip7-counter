// "Who is most likely to…", in English|Italian. The first list is for everybody, the second is spicier.
import { lang } from '../shared/lang.js';
const CLASSIC = `fall asleep first tonight|addormentarsi per primo stasera
become famous|diventare famoso
become a millionaire|diventare milionario
lose their phone|perdere il telefono
arrive late to their own wedding|arrivare tardi al proprio matrimonio
cry during a cartoon|piangere guardando un cartone
eat something off the floor|mangiare qualcosa caduto per terra
get lost with the navigator on|perdersi con il navigatore acceso
survive a zombie attack|sopravvivere a un attacco di zombie
be the first to die in a horror film|morire per primo in un film horror
talk to animals as if they were people|parlare con gli animali come fossero persone
end up on the evening news|finire al telegiornale
forget a friend's birthday|dimenticare il compleanno di un amico
burn plain pasta|bruciare la pasta in bianco
start a business|aprire un'azienda
move to the other side of the world|trasferirsi dall'altra parte del mondo
win a reality show|vincere un reality
get kicked out of a museum|farsi cacciare da un museo
sing in the shower every morning|cantare sotto la doccia ogni mattina
laugh at a funeral|ridere a un funerale
adopt ten cats|adottare dieci gatti
buy something useless at three in the morning|comprare qualcosa di inutile alle tre di notte
believe a fake news story|credere a una notizia falsa
reply to a message after a week|rispondere a un messaggio dopo una settimana
send a message to the wrong person|mandare un messaggio alla persona sbagliata
trip over nothing|inciampare sul nulla
become president|diventare presidente
write a book|scrivere un libro
run a marathon without training|correre una maratona senza allenarsi
live to a hundred|vivere fino a cent'anni
be scared of a spider|avere paura di un ragno
cheat at cards|barare a carte
argue with a referee on TV|litigare con l'arbitro in TV
spend all their money on food|spendere tutti i soldi in cibo
order the same dish every time|ordinare sempre lo stesso piatto
take a hundred photos for one post|fare cento foto per un solo post
be a secret agent|essere un agente segreto
get a ridiculous tattoo|farsi un tatuaggio ridicolo
forget why they entered a room|dimenticare perché è entrato in una stanza
start dancing without music|mettersi a ballare senza musica
miss a flight|perdere un aereo
eat a whole pizza and ask for another|mangiare una pizza intera e chiederne un'altra
give the best advice|dare i consigli migliori
never follow their own advice|non seguire mai i propri consigli
lose an argument with a child|perdere una discussione con un bambino
pretend to understand and nod|fare finta di capire e annuire
quit everything and open a beach bar|mollare tutto e aprire un chiosco in spiaggia
sleep through an earthquake|dormire durante un terremoto
break something in a shop|rompere qualcosa in un negozio
cry over a football match|piangere per una partita di calcio
become a strict parent|diventare un genitore severo
be late because of their hair|fare tardi per colpa dei capelli
know everyone in town|conoscere tutti in città
have a conversation with themselves|parlare da solo ad alta voce
fix something and make it worse|aggiustare una cosa e peggiorarla
go to space|andare nello spazio
forget to pay the bill|dimenticarsi di pagare il conto
order water at a party|ordinare acqua a una festa
make friends in a queue|fare amicizia in fila
watch a whole series in one night|guardare un'intera serie in una notte
be saved in every phone as "do not answer"|essere salvato in rubrica come "non rispondere"
steal the last slice|rubare l'ultima fetta
win at a game without knowing the rules|vincere a un gioco senza sapere le regole
complain about the weather|lamentarsi del tempo
wear two different socks|mettersi due calzini diversi
scream on a roller coaster|urlare sulle montagne russe
talk during the whole film|parlare per tutto il film
keep a secret for life|mantenere un segreto per tutta la vita
tell a secret in five minutes|spifferare un segreto in cinque minuti
be the last to leave a party|andare via per ultimo da una festa`;
const SPICY = `text an ex tonight|scrivere a un ex stasera
fall in love on holiday|innamorarsi in vacanza
kiss a stranger|baciare uno sconosciuto
get married in Las Vegas|sposarsi a Las Vegas
flirt to get a free drink|flirtare per un drink gratis
date two people at once|uscire con due persone insieme
have a secret crush in this room|avere una cotta segreta in questa stanza
be stalking someone's profile right now|spiare il profilo di qualcuno proprio adesso
like an old photo by mistake|mettere like per sbaglio a una vecchia foto
drunk call their boss|chiamare il capo da ubriaco
dance on a table|ballare su un tavolo
wake up without remembering the night|svegliarsi senza ricordare la serata
lie about their age|mentire sull'età
be banned from a bar|essere bandito da un bar
fake being ill to skip work|fingersi malato per saltare il lavoro
go out for one drink and return at dawn|uscire per un drink e tornare all'alba
fall for the wrong person again|innamorarsi ancora della persona sbagliata
get back with an ex|tornare con un ex
swim naked at night|fare il bagno nudo di notte
sleep at the first person's house they meet|finire a dormire a casa di un appena conosciuto
fake a phone call to escape a date|fingere una telefonata per scappare da un appuntamento
read their partner's messages|leggere i messaggi del partner
say I love you after a week|dire ti amo dopo una settimana
make a scene of jealousy|fare una scenata di gelosia
have a secret profile|avere un profilo segreto
cry in a club toilet|piangere nel bagno di una discoteca
throw up first tonight|vomitare per primo stasera
marry for money|sposarsi per soldi
end up in the arms of a friend's ex|finire tra le braccia dell'ex di un amico
use a cheesy chat-up line|usare una frase da rimorchio imbarazzante
disappear without saying goodbye|sparire senza salutare
spend the rent on a night out|spendere l'affitto in una serata
kiss someone in this room before dawn|baciare qualcuno in questa stanza prima dell'alba
send a voice message of ten minutes while drunk|mandare un vocale di dieci minuti da ubriaco
have the most embarrassing search history|avere la cronologia più imbarazzante
have a one-night story nobody knows about|avere una storia di una notte che nessuno sa
be woken up by the neighbours' complaints|essere svegliato dalle proteste dei vicini
undress first at a party|spogliarsi per primo a una festa
forget the name of a date|dimenticare il nome di chi ha davanti a un appuntamento
fall in love with a bartender|innamorarsi del barista`;
const read = (t, spicy) => t.split('\n').map(l => { const [en, it] = l.split('|'); return { spicy, en, it }; });
export const PROMPTS = [...read(CLASSIC, 0), ...read(SPICY, 1)];
/** set: 0 classic, 1 spicy, 2 both */
export const promptsFor = set => PROMPTS.flatMap((p, i) => (set === 2 || p.spicy === set ? [i] : []));
export const prompt = i => PROMPTS[i]?.[lang === 'it' ? 'it' : 'en'] ?? '?';

// Italian for this game only: English|Italian. The names of the drinks bring their own, in drinks.js.
import { DRINKS, TYPES } from './drinks.js';
export default `
Drink counter|Contatore di drink
Everybody counts their drinks. The top five stand on the podium.|Ognuno conta i suoi drink. I primi cinque salgono sul podio.
Nothing changes: everybody counts on their own phone and nobody waits for a turn.|Non cambia niente: ognuno conta sul suo telefono e nessuno aspetta il turno.
Start counting|Iniziate a contare
Tap your drink whenever you have one. Water and alcohol-free drinks take off half a drink.|Quando bevi qualcosa, tocca il tuo drink. Acqua e analcolici tolgono mezzo drink.
# alcohol-free|# analcolici
Every drink with alcohol counts 1. Water and alcohol-free drinks take off half a drink, never below zero.|Ogni drink alcolico vale 1. Acqua e analcolici tolgono mezzo drink, mai sotto zero.
Everybody sees the ranking: by number of drinks, by alcohol, or for a single drink.|Tutti vedono la classifica: per numero di drink, per alcol o per un singolo drink.
A wrong tap? Take it back at once, or change it later under "My drinks".|Hai toccato quello sbagliato? Toglilo subito, o cambialo dopo in "I miei drink".
In the 3D view the top five stand on the podium and everybody else cheers from the stands.|Nella vista 3D i primi cinque sono sul podio e tutti gli altri tifano dagli spalti.
It runs all evening: close it and open it again whenever you like.|Va avanti tutta la sera: chiudilo e riaprilo quando vuoi.
The final score counts|Il punteggio finale conta
Number of drinks|Il numero di drink
Amount of alcohol|La quantità di alcol
Drinks|Drink
3D|3D
drinks|drink
drink|drink
# drink|# drink
# drinks|# drink
# unit|# unità
# units|# unità
(you)|(tu)
(left)|(via)
Units|Unità
Alcohol|Alcol
By drink|Per drink
Place #|Posto #
Ranking|Classifica
One unit is 12 g of alcohol: about a small beer, a glass of wine or a shot.|Un'unità è 12 g di alcol: circa una birra piccola, un bicchiere di vino o uno shot.
Who is here|Chi c'è
Group the drinks|Raggruppa i drink
Show every single drink|Mostra ogni singolo drink
Nothing yet. Who starts?|Ancora niente. Chi comincia?
↶ Take back:|↶ Togli:
↷ Put back:|↷ Rimetti:
Taken back|Tolto
Another drink|Un altro drink
My drinks|I miei drink
Which drink was it?|Che drink era?
What are you having?|Cosa bevi?
Search|Cerca
Not in the list? Add yours|Non c'è? Aggiungi il tuo
Not in the list yet. Add it as your own.|Non è ancora nella lista. Aggiungilo tu.
Added tonight|Aggiunti stasera
Tap a drink to change or delete it.|Tocca un drink per cambiarlo o eliminarlo.
Nothing yet. Your first drink will be here.|Ancora niente. Il tuo primo drink apparirà qui.
Small|Piccolo
Normal|Normale
Large|Grande
# ml|# ml
Small, # ml|Piccolo, # ml
Normal, # ml|Normale, # ml
Large, # ml|Grande, # ml
It was another drink|Era un altro drink
Delete it|Elimina
Deleted|Eliminato
Changed|Modificato
Your own drink|Il tuo drink
What is it called?|Come si chiama?
How strong?|Quanto è forte?
How big?|Quanto è grande?
No alcohol|Analcolico
Light, like beer|Leggero, come una birra
Medium, like wine|Medio, come il vino
Strong, like a cocktail|Forte, come un cocktail
Very strong, like a spirit|Molto forte, come un distillato
Shot|Shot
Wine glass|Calice
Glass|Bicchiere
Can|Lattina
Pint|Pinta
Everybody at the table finds it in the list from now on.|Da adesso lo trovano tutti nella lista.
Add it|Aggiungi
Change it|Cambia
Give it a name first|Prima dagli un nome
That is a lot of drinks: the list is full|Sono tantissimi drink: la lista è piena
Champion of each drink|Il record di ogni drink
` + [...Object.values(TYPES), ...Object.values(DRINKS)].map(d => `${d.n}|${d.it}`).join('\n') + '\n';

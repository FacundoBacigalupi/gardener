"""Correcciones manuales de nombres comunes. Se ejecuta después de gbif_names.py.

Uso: python scripts/manual_names.py src/data
"""
import json, sys

data = sys.argv[1]
names = json.load(open(data + '/commonNames.json', encoding='utf-8'))
species = set(json.load(open(data + '/plantLabels.json', encoding='utf-8')))
over = {
 'Rhododendron indicum':'Azalea','Rhododendron simsii':'Azalea de maceta',
 'Dracaena trifasciata':'Lengua de suegra, Sansevieria','Epipremnum aureum':'Potus','Portulacaria afra':'Portulacaria, Árbol de la abundancia',
 'Graptopetalum paraguayense':'Planta fantasma','Pachira aquatica':'Pachira, Árbol del dinero','Crassula ovata':'Árbol de jade',
 'Ficus elastica':'Gomero, Árbol del caucho','Chlorophytum comosum':'Cinta, Lazo de amor','Ficus benjamina':'Ficus benjamina',
 'Hydrangea macrophylla':'Hortensia','Adenium obesum':'Rosa del desierto','Schefflera arboricola':'Cheflera','Euphorbia milii':'Corona de Cristo',
 'Zamioculcas zamiifolia':'Zamioculca','Spathiphyllum wallisii':'Espatifilo, Cuna de Moisés','Dracaena fragrans':'Palo de agua',
 'Dracaena marginata':'Drácena marginata','Aloe vera':'Aloe vera, Sábila','Euphorbia pulcherrima':'Estrella federal, Flor de Pascua',
 'Plectranthus scutellarioides':'Cóleo','Coleus scutellarioides':'Cóleo','Fittonia albivenis':'Fitonia','Monstera adansonii':'Monstera adansonii',
 'Monstera pinnatipartita':'Monstera pinnatipartita','Monstera tuberculata':'Monstera tuberculata','Epipremnum pinnatum':'Potus cola de dragón',
 'Goeppertia roseopicta':'Calatea roseopicta','Goeppertia makoyana':'Calatea pavo real','Goeppertia insignis':'Calatea lancifolia',
 'Goeppertia zebrina':'Calatea cebra','Gerbera jamesonii':'Gerbera','Caladium bicolor':'Caladio','Anthurium andraeanum':'Anturio',
 'Asplenium nidus':'Helecho nido de ave','Schlumbergera truncata':'Cactus de Navidad','Salvia rosmarinus':'Romero','Lavandula angustifolia':'Lavanda',
 'Codiaeum variegatum':'Crotón','Clivia miniata':'Clivia','Begonia maculata':'Begonia de lunares','Curio rowleyanus':'Planta rosario',
 'Hoya carnosa':'Flor de cera','Nephrolepis exaltata':'Helecho de Boston','Impatiens walleriana':'Alegría del hogar',
 'Yucca gigantea':'Yuca de interior','Tradescantia zebrina':'Amor de hombre','Chrysanthemum × morifolium':'Crisantemo',
 'Citrus × limon':'Limonero','Mentha spicata':'Menta, Hierbabuena','Sansevieria cylindrica':'Sansevieria cilíndrica',
 'Scindapsus pictus':'Potus satinado','Pilea peperomioides':'Planta del dinero china','Peperomia obtusifolia':'Peperomia',
 'Dieffenbachia seguine':'Difenbaquia','Kalanchoe blossfeldiana':'Kalanchoe','Crassula arborescens':'Jade plateado',
}
for k, v in over.items():
    if k in species:
        names[k] = v
json.dump(names, open(data + '/commonNames.json', 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=0)

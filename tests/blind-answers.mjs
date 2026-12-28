// Written BEFORE the neural network existed and never used for training or tuning.
// [question, 1 = right / 0 = wrong, text]. Messy on purpose, the way students type.
const s = (id, yes, no) => [...yes.map(t => [id, 1, t]), ...no.map(t => [id, 0, t])];
export const BLIND = [
...s('pressure', ['its feet r big so weight gets spread and less pressure on sand', 'camel has large padded feet, so the force acts on more area', 'horse hoof is narrow so it presses harder on a small spot', 'pressure = force/area and the area under a camel is more'],
  ['the camel is taller so it does not sink', 'horse is heavy animal', 'because camel drinks less water', 'large feet increase the pressure so it stays up']),
...s('friction', ['powder makes it smooth so the striker doesnt get stopped', 'it reduces the rubbing force', 'less friction so it goes far', 'the grains keep the striker from gripping the board so it slides easily'],
  ['powder makes the striker faster by pushing it', 'friction goes up because of powder', 'the striker becomes light in weight', 'the powder is slippery like water so it is heavy']),
...s('sound', ['there isnt any air up there for the sound to move through', 'vacuum has no particles so vibrations cant pass', 'sound needs something like air or water and space has nothing', 'no medium to carry it'],
  ['sound is slower than light', 'because they are floating and there is no gravity', 'the suit is blocking his ears', 'space has different air which stops sound']),
...s('reflection', ['when its still its like a flat mirror but ripples send the light all over', 'the waves make the surface bumpy and light goes everywhere', 'irregular reflection happens because the water is not smooth', 'reflected rays are no longer parallel so you cant see a proper image'],
  ['the ripples hide your face under water', 'light gets absorbed when water moves', 'water stops being shiny because it is wet', 'the pond becomes too dark to see']),
...s('combustion', ['air cant get in so fire stops', 'the flame uses up the oxygen under the lid', 'by blocking oxygen', 'fire needs air to burn and the lid shuts it out'],
  ['the lid is made of metal and metal is stronger than fire', 'the lid cools down the oil to zero', 'it traps the fire so it cannot escape', 'the lid gives carbon to the flame']),
...s('microbes', ['yeast breathes out co2 and the bubbles puff it up', 'the yeast produces a gas inside the dough', 'yeast eats sugar n makes carbon dioxide', 'gas is trapped as bubbles so dough gets bigger'],
  ['the dough gets air from the room', 'yeast grows as big as the dough', 'heat makes the dough expand like metal', 'because flour absorbs the water and swells']),
...s('cells', ['its hard so it supports the plant', 'the wall gives strength and keeps the cells in shape', 'cell wall is a stiff covering that holds the plant straight', 'each cell is firm like a box so together they stand'],
  ['the cell wall carries water from roots to leaves', 'it makes glucose', 'cell wall is where the nucleus lives', 'because the cell wall is flexible like rubber']),
...s('static', ['the clothes rub and become charged and then discharge', 'its static, charges jump between sweater and shirt', 'electrons get rubbed off and make little sparks', 'because of friction charges collect and make a spark in air'],
  ['the wool catches fire for a second', 'the sweater is made with metal wires', 'because the room is dark your eyes see stars', 'the sweater is giving out heat as light']),
...s('density', ['ship has lots of empty space with air so overall its less dense', 'nail is solid and denser than water', 'the average density of the ship is lower than water', 'the ship is wide and hollow so it pushes away a lot of water'],
  ['ship floats because the sea is salty and strong', 'ships have engines and nails dont', 'the ship has a higher density so water holds it']),
...s('moon', ['moon goes round us so we only see some of the side that is lit', 'half is always lit but only a bit of it faces us', 'its about where the moon is in its orbit and how much of the bright side we see', 'the sunlit part is mostly pointing away from earth'],
  ['yes it is the shadow of earth', 'the sun only shines on a small piece of the moon', 'clouds come in front', 'the moon becomes thin and then grows again']),
];

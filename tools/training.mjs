// Hand-written example answers for the typed question of each concept.
// yes / no train the model. testYes / testNo are never trained on; they only measure it.
const s = x => x.trim().split('\n').map(l => l.trim()).filter(Boolean);
const T = (yes, no, testYes, testNo) => ({ yes: s(yes), no: s(no), testYes: s(testYes), testNo: s(testNo) });
export const TRAINING = {
pressure: T(`
camels feet are wide so the weight is spread over a larger area and the pressure is less
the camel has broad feet so pressure on the sand is low
bigger feet means bigger area so less pressure
large area of the feet spreads the weight
its feet have more area so it puts less pressure on the sand
horse hooves are small so the pressure is more and it sinks
the horse has a small area so high pressure
because the camel has wide feet which spread out its weight
pressure is force divided by area and camel feet have a larger area
wide feet lower the pressure
the weight is shared over a big area of sand
small hooves push on a small area so the pressure is higher
camel foot covers more sand so pressure is smaller
the force is spread over a larger surface
`, `
the camel is lighter than the horse
because the horse is heavier
camels are used to the desert
the camel is stronger
the horse runs faster so it sinks
camels have a hump that stores water
the camel has less weight
sand is soft and hot
the camel walks slowly
the horse is not from the desert
camels feet are small so the pressure is high
wide feet give more pressure on the sand
because camel has long legs
the camel does not have any force
bigger area means more pressure
`, `
the camels broad feet spread the weight so there is less pressure
since the camel has bigger feet the area is large and pressure is low
hooves have a smaller area so there is more pressure on the sand
camel feet are large and share the weight over more sand
`, `
the horse weighs more than the camel
camels live in the desert so they know how to walk
because the camel is slow and strong
the camel has long legs and a hump
`),
friction: T(`
the powder reduces friction so the striker slides further
there is less friction between the striker and the board
powder makes the board smooth so friction is less
friction decreases so it does not slow down quickly
the powder fills the tiny bumps so there is less friction
powder makes the surface more slippery
less friction means the striker keeps moving longer
it lowers the friction force on the striker
the surface becomes smoother and the striker slows down less
because the powder decreases rubbing between the striker and board
the board has low friction after the powder
powder stops the surfaces catching on each other
the force that slows the striker is smaller
smooth surface has less friction
`, `
the powder increases friction
the powder pushes the striker forward
the striker becomes lighter
the player hits it harder
powder gives the striker more energy
there is more friction so it goes further
the powder makes the striker heavier
the board becomes tilted
because powder is white
the powder makes the surface rough
the powder adds force to the striker
the striker has more weight
the air pushes the striker
powder makes the board rough so it grips more
`, `
friction gets reduced by the powder so the striker moves further
the powder makes it slippery and smooth
less rubbing between the board and the striker so it does not slow down
there is low friction because of the powder
`, `
the powder gives a push to the striker
because the striker gets lighter with powder
powder increases the friction on the board
the player used more force
`),
sound: T(`
there is no air in space so sound cannot travel
sound needs a medium and space is a vacuum
space is empty so there is nothing to carry the vibrations
because there is no medium in space
sound cannot travel through a vacuum
there are no particles in space to pass on the vibration
no air to carry the sound to him
space has no air
sound waves need matter like air to travel and there is none
vibrations have nothing to travel through
there is no matter between them to carry sound
it is a vacuum so sound does not travel
without air sound cannot reach him
no particles to vibrate so no sound reaches him
`, `
space is too far and too big
space is very cold
the helmet blocks the sound
the spanners do not vibrate in space
sound is too slow in space
there is no gravity in space
he is too far away
the sound goes up
the air in space is too thick
the sound is very soft
because there is no light in space
the astronaut is not listening
metal does not make sound
the spanners are too light in space
gravity stops the sound
`, `
since space is a vacuum there is no medium for the sound
space does not have air to carry vibrations
there are no air particles so the sound cannot travel
nothing is there to carry the sound because space is empty
`, `
there is no gravity so sound cannot move
his helmet is too thick
because space is cold and dark
the friend is far away
`),
reflection: T(`
still water is smooth so it reflects light regularly but ripples scatter it
ripples make the surface uneven so the light goes in different directions
the surface is not flat so light is scattered
rough water gives diffuse reflection
ripples make light reflect in many directions
the calm water acts like a smooth mirror and the ripples break it
when the water is moving the rays bounce off at different angles
flat water reflects rays in one direction
the ripples scatter the light so no clear image forms
regular reflection changes to irregular reflection
the surface becomes rough and light rays spread everywhere
uneven surface reflects the light in all directions
smooth surface gives a clear image and rough surface does not
light is reflected in different directions by the waves
`, `
the ripples make the water dirty
the water becomes darker
the light stops when there are ripples
the ripples absorb all the light
the water is deeper
water does not reflect light
the ripples are too fast for the eyes
the sun goes behind a cloud
the ripples make the water colder
light cannot reach the water
the fish move the water
because the water is transparent
the pond has less water
ripples bend my face
the ripples block the light
`, `
ripples make the surface rough so light is scattered in different directions
the still water is flat and smooth like a mirror
light bounces in many directions from the uneven water
the rays reflect at different angles because the surface is not flat
`, `
the water becomes dirty when it moves
ripples soak up the light
because the pond is deep
there is no light when it ripples
`),
combustion: T(`
the lid cuts off the air so there is no oxygen
fire needs oxygen and the lid stops it getting in
it blocks the oxygen supply
no air can reach the fire
the lid stops air from entering so the fire dies
the fire cannot get oxygen
oxygen is needed for burning and the lid removes it
it smothers the fire by keeping out air
the supply of air is cut
without oxygen the fire goes out
the oxygen gets used up and no new air comes in
covering the pan keeps out the oxygen
the lid prevents oxygen from reaching the oil
it stops the air supply
`, `
the lid is cold so it freezes the fire
the lid is heavy and crushes the fire
the lid makes the oil disappear
the lid absorbs the fire
the lid gives oxygen to the fire
metal does not burn
the fire is scared of metal
the lid removes the oil
the lid adds water
the fire has no space to move
the lid lets in more air
the smoke puts out the fire
the lid pushes the fire down
fire needs carbon dioxide and the lid stops it
the lid makes the pan heavier
`, `
the lid blocks the air so the fire has no oxygen
fire cannot burn without oxygen and the lid keeps it out
it cuts off the oxygen supply to the oil
air cannot enter so the fire goes out
`, `
the lid is heavy so it presses the fire
because metal is cold and cools it at once
the lid takes away the oil
the lid gives more air to the fire
`),
microbes: T(`
yeast makes carbon dioxide gas which forms bubbles
the yeast gives out carbon dioxide
yeast eats the sugar and releases gas
gas bubbles made by the yeast push the dough up
carbon dioxide is produced by yeast
the yeast ferments the sugar and makes gas
bubbles of gas get trapped in the dough
the yeast respires and gives off carbon dioxide
yeast feeds on sugar and makes carbon dioxide which makes the dough swell
because of the gas released by yeast
fermentation by yeast produces gas
the yeast grows in warmth and releases co2
co2 from the yeast makes bubbles
tiny gas bubbles make it rise
`, `
the heat makes the flour bigger
the yeast becomes bigger and fills the dough
the dough absorbs water from the air
the water boils inside
the yeast makes oxygen
the yeast pushes the dough with its legs
warm air goes into the dough
the flour grows
the yeast eats the dough
the dough gets hot and expands
the salt makes it rise
the yeast adds water to the dough
the bacteria make it bad
the yeast multiplies and takes up space
the dough melts
`, `
yeast releases carbon dioxide and the bubbles make it rise
the gas from the yeast gets trapped in the dough
the yeast uses the sugar and produces carbon dioxide gas
fermentation makes bubbles of gas
`, `
the flour expands because of the heat
the yeast becomes very big
water in the dough boils
warm air enters the dough from outside
`),
cells: T(`
the cell wall is rigid and gives support
the cell wall is hard so it gives shape and strength
it is firm and holds the plant up
cell walls are stiff and support the plant
it provides strength and structure to the cells
the wall keeps the cell in a fixed shape
the strong wall supports each cell so the plant stands
it makes the cells rigid
the cell wall gives rigidity
it is a tough outer layer that supports the plant
it gives support like bones do
the wall makes plant cells strong and firm
the hard walls stack like bricks and hold the plant up
it gives shape and support
`, `
the cell wall makes food
the cell wall controls the cell
the cell wall stores water
the cell wall has chlorophyll
it lets the plant breathe
the wall is soft and bends
the cell wall takes water from the soil
it protects the plant from the sun
the cell wall contains the nucleus
it gives the plant energy
the cell wall makes the plant green
the roots hold the plant
plants have small bones inside
the wall is thin and weak
it helps the plant make sunlight into food
`, `
the wall is stiff so it supports the plant
it gives the cell a firm shape and strength
cell walls are hard and strong and hold up the plant
it provides support and rigidity
`, `
the cell wall makes food from sunlight
it stores water for the plant
the cell wall controls everything in the cell
it gives energy to the plant
`),
static: T(`
rubbing charges the sweater and the charge jumps as sparks
static electricity builds up from rubbing and discharges
the friction transfers electrons and they jump through the air
the sweater rubs on the shirt and gets charged
charges build up and are released as sparks
electrons move from one cloth to the other when rubbed
static charge is made by rubbing
the sparks are small electric discharges
the wool becomes charged because of rubbing
charge collects on the sweater and then jumps
opposite charges jump across the air like tiny lightning
rubbing causes static electricity
electric charge builds up on the clothes
the charges on the sweater discharge through the air
`, `
the wool is burning
the sweater is too hot
the sweater has a battery
there is a fire in the clothes
the wool is old and breaking
the threads are breaking
the light is reflected by the wool
the wool has magnets
the body makes light
the sweater stores sunlight
the dry air is burning
the wool is shiny
the sweater is tight
the water in the wool makes the sound
the cold air makes a noise
`, `
rubbing makes static charge that jumps as a spark
static electricity from the wool rubbing on my shirt
the charge builds up on the clothes and then discharges
electrons get transferred by rubbing and make sparks
`, `
the wool gets hot and burns a little
the threads of the sweater are breaking
because the sweater is shiny in the dark
the sweater stored light from the sun
`),
density: T(`
the ship is hollow and has air so its density is less than water
the ship has a lower average density than water
the nail is solid so it is denser than water
the ship contains a lot of air which makes its density low
overall density of the ship is less than water
the nail has a higher density than water
the ship is hollow and full of air
the ship takes up more space so it is less dense
ship displaces a lot of water because of its shape
the shape of the ship pushes away more water
the hollow shape makes the ship less dense
air inside the ship lowers its density
steel nail is more dense than water but the ship with air is less dense
the ship pushes aside water equal to its weight
`, `
the ship is lighter than the nail
the nail is heavier than the ship
the ship has an engine that keeps it up
the ship is made of a different steel
the ship is moving fast
the nail is sharp and cuts the water
big things float and small things sink
the ship is denser than water
the sea is deep
the captain steers the ship
the nail is too small to float
the ship is painted
the nail has less density than water
salt water pushes only ships
the ship has less weight
`, `
the ship is hollow with air inside so its density is lower than water
the nail is solid steel and denser than water
the average density of the ship is less than the water
because of its hollow shape the ship is less dense
`, `
the engine of the ship keeps it floating
the nail is small and sharp so it sinks
because big things float
the ship is lighter than a nail
`),
moon: T(`
we only see part of the lit half of the moon
the sun lights half the moon and we see a small part of that half
the moon goes around the earth so we see different amounts of the lit side
it depends on the position of the moon in its orbit
most of the bright side is facing away from us
the angle between the sun earth and moon changes
the moon revolves around the earth so the part we see changes
we see just a little of the sunlit side
the lit half is mostly turned away from us
as the moon orbits we see less of its bright half
half the moon is always lit but we see only a slice
the bright part we can see changes as the moon moves round us
only a small part of the sunlit side faces the earth
the moon position changes so we see a thin part of the lit half
`, `
the earths shadow falls on the moon
the shadow of the earth covers it
the clouds cover the moon
the moon gets smaller
the moon changes its shape
the sun covers part of the moon
the moon makes less light on some days
the moon turns off
the moon is far away
your cousin is right it is the shadow
the moon breaks and grows back
the stars block the moon
the earth blocks the sunlight from the moon
the moon loses its light
the moon is hiding behind the earth
`, `
the moon orbits the earth and we see only a part of its lit side
half of the moon is lit by the sun and we see a thin slice
only a small part of the bright half faces us
because the position of the moon changes we see less of the lit half
`, `
the shadow of the earth covers most of it
clouds hide the rest of the moon
the moon shrinks and grows every month
the earth blocks the light of the sun
`),
};

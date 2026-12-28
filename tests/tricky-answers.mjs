// Deliberately awkward answers: negations, reversed claims, typos, gibberish. [question, 1 = right, text]
// Never add these to the training set; they show where the classifier breaks.
export const TRICKY = [
['pressure',0,'the camel has less pressure because it is lighter'],['pressure',0,'camels feet are small so there is more pressure'],['pressure',0,'the pressure is not less because the area is large'],['pressure',1,'the camels preasure is less becuase of large area of feet'],
['pressure',0,'the horse has wide feet which spread its weight'],['friction',0,'powder does not reduce friction'],['friction',0,'there is no less friction, the powder pushes it'],['friction',1,'becuase the frictoin is reduced'],
['friction',0,'powder increases friction so it slides further'],['sound',0,'there is air in space but it is thin'],['sound',0,'sound can travel through a vacuum but he was not listening'],['sound',1,'no medium'],
['reflection',0,'ripples make the water smooth so light scatters'],['reflection',1,'diffused reflection happens on the wavy water'],['combustion',0,'the lid gives oxygen'],['combustion',0,'the lid does not stop oxygen'],['combustion',1,'no oxygen gets in'],
['microbes',0,'yeast makes oxygen gas bubbles'],['microbes',1,'yeast releases gas'],['cells',0,'the cell wall is not strong and gives no support'],['cells',1,'gives shape'],['static',1,'static electricity'],['static',0,'there is no static electricity it is fire'],
['density',0,'the ship has more density than water'],['density',0,'the nail is less dense than water and the ship is more dense'],['density',1,'ship has air in it so less dense'],['moon',0,'earth shadow covers the lit half of the moon'],['moon',1,'it is not the earths shadow we only see part of the lit side'],['moon',1,'not shadow'],
['moon',0,'asdf qwer zxcv'],['sound',0,'i dont know'],['pressure',0,'pressure'],['pressure',0,'friction makes the light go'],
];

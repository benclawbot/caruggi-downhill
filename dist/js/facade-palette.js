// Pigments are encoded in sRGB, then converted to linear by Three vertex colors.
// These tint measured limewash; they are NOT literal screen colors or a color grading LUT.
export const pigments=Object.freeze({
 ochre:     [0xd59843,0xeaad4f,0xe2a252], // yellow iron oxide, natural earths
 honey:     [0xf1c36b,0xeab254,0xedc783],
 terracotta:[0xc96d4e,0xbc684c,0xd9825d],
 coral:     [0xe38b6e,0xda7665,0xe69278],
 rose:      [0xcf8385,0xd69391,0xcd777d],
 apricot:   [0xe9a77c,0xe0a06e,0xe7aa86],
 sage:      [0xa2b598,0x9bb18d,0xabbf9c],
 blue:      [0x87a8ba,0x839eae,0x92aec0],
 sand:      [0xdfc49c,0xe6ceac,0xd4bc92]
});
// Slots are weights; order is intentionally interleaved, not a repeating stripe of houses.
// The rose arch district and historic uphill lanes keep their warmer identities.
const neighborhood={
 lanterna:'honey sand ochre terracotta apricot sage ochre sand coral',
 simone:'sand apricot ochre terracotta sage sand honey rose',
 pratone:'sage sand ochre apricot honey',
 chiodo:'honey apricot sage terracotta coral ochre blue sand rose sage',
 cavallo:'ochre coral honey terracotta sand rose sage ochre',
 gerolamo:'coral apricot rose terracotta coral honey rose sand',
 costa:'honey blue ochre sand sage terracotta apricot rose',
 castelletto:'rose sand sage apricot coral ochre blue honey',
 villa:'honey sand apricot ochre rose terracotta blue sand',
 carbonara:'coral terracotta apricot rose honey sage ochre',
 incarnazione:'terracotta sand ochre apricot rose honey',
 turchine:'rose coral sand apricot ochre rose blue',
 nicolosio:'terracotta coral ochre apricot sage rose sand blue',
 zecca:'ochre rose terracotta sand honey sage coral blue apricot'
};
const lots=Object.fromEntries(Object.entries(neighborhood).map(([k,v])=>[k,v.split(' ')]));
const cornice={
 warm:[0xf0d8ac,0xefddbd,0xe0cba8,0xe7cfad],
 red:[0xf3dcc2,0xe8ccb5,0xf2dac4,0xd9c4b0],
 cool:[0xe9ddc5,0xdcd6c2,0xe9d6b8,0xe7dbca]
};
// These multiply a *neutral* patinated shutter substrate. Returning actual distinct paints,
// rather than coloring a baked-green leaf brown, keeps blue-gray and oxblood shutters plausible.
const joinery={
 bottle:0x729582,juniper:0x647c6d,olive:0x929263,sage:0x9eae8f,marine:0x6d8396,oxblood:0x956b5c,walnut:0x968069,dove:0xbeb9a6
};
const pair={
 ochre:['bottle','bottle','juniper','marine','olive'],honey:['juniper','sage','marine','bottle','oxblood'],
 terracotta:['sage','bottle','juniper','dove','olive'],coral:['bottle','juniper','sage','marine','dove'],
 rose:['bottle','sage','marine','olive','dove'],apricot:['bottle','marine','walnut','sage','olive'],
 sand:['bottle','marine','oxblood','olive','juniper'],sage:['juniper','dove','walnut','olive','marine'],
 blue:['juniper','dove','oxblood','marine','walnut']
};
const fraction=n=>n-Math.floor(n),pick=(a,n)=>a[Math.min(a.length-1,Math.floor(Math.max(0,n)*a.length))];
export function facadeFinish(zone,u,v,w){
 const name=pick(lots[zone]||lots.zecca,u),tone=pick(pigments[name],fraction(u*16.937+w*.493)),trimFamily=(name==='rose'||name==='coral'||name==='terracotta')?'red':(name==='blue'||name==='sage')?'cool':'warm',paint=pick(pair[name],w);
 return {name,wall:tone,trim:pick(cornice[trimFamily],v),shutter:joinery[paint],joinery:paint,
  // Grain scale may vary mildly with the render hand. World anchored offsets stop neighboring
  // façades from wearing exactly the same salt line at every floor. No new texture or draw call.
  grainScale:.87+.26*fraction(2.73*u+.41*v),grainOrigin:7.3*w+1.8*v}
}
export const skyline=[0xdca16a,0xd59672,0xd9b578,0xc09b9c,0xb0bc9f,0xe3c7a5,0xd2a58a,0xb2bbc1,0xcb9177,0xe1bd89];
export const roofTints=[0xd19070,0xbc745d,0xc88461,0xd29c7c];
export const rossoWall=[0xda8477,0xe19483,0xcf796d,0xdd8a78];

import {readFile,writeFile} from 'node:fs/promises';
import {read} from 'shapefile';
import {geoArea,geoContains} from 'd3-geo';
const source='natural-earth/ne_110m_admin_0_countries';
const data=await read(source+'.shp', source+'.dbf',{encoding:'utf-8'});
const clean=v=>typeof v==='string'?v.replaceAll('\0','').trim():v;
const features=data.features.map((f)=>{
 const p=f.properties, iso=clean(p.ISO_A3_EH)||clean(p.ISO_A3), neId=clean(p.ADM0_A3), id=iso!=='-99'&&iso?iso:'NE-'+neId;
 return {type:'Feature',id,properties:{neId,name:clean(p.NAME_EN)||clean(p.ADMIN),region:clean(p.CONTINENT),label:[p.LABEL_X,p.LABEL_Y]},geometry:f.geometry};
});
const ds={type:'FeatureCollection',features};
if(features.length!==177)throw new Error('Unexpected record count');
if(features.some(f=>geoArea(f)>2*Math.PI))throw new Error('GeoJSON winding incompatible with d3');
if(new Set(features.map(f=>f.id)).size!==177)throw new Error('Duplicate feature ids');
await writeFile('countries.json',JSON.stringify(ds));
console.log('Converted',features.length, 'records from Natural Earth; source coordinate arrays are unchanged');

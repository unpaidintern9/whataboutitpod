import {mkdir,copyFile} from 'node:fs/promises';
for(const file of ['app/bootstrap','app/live','features/live/gateway']){const target='dist/'+file+'.js';await mkdir(target.slice(0,target.lastIndexOf('/')),{recursive:true});await copyFile(file+'.mjs',target);}

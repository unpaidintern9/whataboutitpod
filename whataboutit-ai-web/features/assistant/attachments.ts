import {attachments} from '../../engine/orchestration/assistant.js';
import type {AttachmentDescriptor} from '../../contracts/assistant.js';
/** Keep actual local handles associated with validated descriptors; no upload or persisted file bytes. */
export class AttachmentSelection<T extends AttachmentDescriptor>{private files:T[]=[];replace(files:readonly T[]){attachments(files);this.files=[...files];}list(){return [...this.files];}descriptors(){return attachments(this.files);}remove(index:number){if(!Number.isInteger(index)||index<0||index>=this.files.length)throw Error('Unknown attachment');this.files.splice(index,1);}clear(){this.files=[];}}

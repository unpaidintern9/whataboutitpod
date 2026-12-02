import {createPrivateChat} from '../../server/private-chat.mjs';
const handle=createPrivateChat();
export default {fetch:handle};

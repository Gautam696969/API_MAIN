const utilsCommon = require("./common");
const { intExcludeGroupArray } = require("../constants");

exports.getEmail = (telecom) => {
  try {
    if (telecom.length > 0) {
      const emails = telecom.filter((item) =>
        item.system ? item.system.toLowerCase() === "email" : false,
      );
      if (emails.length > 0) {
        return emails[0].value;
      }
      return "";
    }
    return "";
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.getPhone = (telecom) => {
  try {
    if (telecom && telecom.length > 0) {
      const phones = telecom.filter((item) =>
        item.system ? item.system.toLowerCase() === "phone" : false,
      );
      if (phones.length > 0) {
        return phones[0].value;
      }
      return "";
    }
    return "";
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.getFullName = (name) => {
  try {
    if (name.length > 0) {
      let fullName = "";
      /*eslint-disable */
      fullName =
        fullName +
        (name[0].given.length > 0 ? name[0].given[0] : '') +
        ' ' +
        (name[0].given.length > 1 ? (name[0].given[1] ? name[0].given[1] + ' ' : '') : '') +
        name[0].family;
      return fullName.charAt(0).toUpperCase() + fullName.slice(1);
    }
    return '';
  } catch (error) {
    return utilsCommon.handleError(error);
  }
}

exports.correctPhoneNumber = (phone) => {
  if (!phone) {
    return null;
  }
  try {
    let numb = phone.toString().match(/\d/g);
    numb = numb.join('');
    return numb;
  } catch (e) {
    return null;
  }
}

exports.getFirstAndLastName = (name) => {
  try {
    if (name.length > 0) {
      return `${name[0].given.length > 0 ? name[0].given[0] : ''} ${name[0].family}`;
    }
    return '';
  } catch (error) {
    return utilsCommon.handleError(error);
  }
}

exports.getFormattedPhone = (phone) => {
  return phone.substring(0, 3) + '-' + phone.substring(3, 6) + '-' + phone.substring(6, 10);
}
/**
 * format phone number based on us
 * @param {number|string} phone phone number
 * @returns {string} (ex: 987654123 => +1 987654123 or 98765412311 => + 98765412311).
 */
exports.updatePhoneNumber = (phone) => {
  try {
    let correctedPhone = phone.replace(/\D/g, '');
    const length = correctedPhone.length;
    if (length === 10) {
      return '+1' + correctedPhone;
    } else if (length > 10) {
      return '+' + correctedPhone;
    } else {
      return correctedPhone;
    }
  }
  catch (e) {
    return '';
  }
}

exports.getAddress = (address) => {
  try {
    let addressArray = [];
    if (address.length > 0) {
      let firstAddress = address[0];
      if (firstAddress.line && firstAddress.line.length > 0) {
        addressArray.push(firstAddress.line[0]);
        if (firstAddress.line.length > 1) {
          addressArray.push(firstAddress.line[1]);
        }
      }
      if (firstAddress.city) {
        addressArray.push(firstAddress.city);
      }
      if (firstAddress.state) {
        addressArray.push(firstAddress.state);
      }
      if (firstAddress.state) {
        addressArray.push(firstAddress.country);
      }
      if (firstAddress.postalCode) {
        addressArray.push(firstAddress.postalCode);
      }
    }
    return addressArray.join(', ');
  } catch (error) {
    return utilsCommon.handleError(error);
  }
}
exports.getQuestionByLanguage = (questionArray, language) => {
  try {
    if (questionArray.length > 0) {
      const filteredLanguage = this.isLanguageExists(questionArray, language) === true ? language : 'en';
      const questions = questionArray.filter(question => question.lang_code.toLowerCase() === filteredLanguage.toLowerCase());
      if (questions.length > 0) {
        return questions[0].value;
      }
      return '';
    }
    return '';
  } catch (error) {
    return utilsCommon.handleError(error);
  }
}
exports.isLanguageExists = (questionArray, language) => {
  try {
    if (questionArray.length > 0) {
      const questions = questionArray.filter(question => question.lang_code.toLowerCase() === language.toLowerCase());
      if (questions.length > 0) {
        return true;
      }
      return false;
    }
    return false;
  } catch (error) {
    return utilsCommon.handleError(error);
  }
}
exports.removeDollarSign = (value) => {
  try {
    let formattedValue = "''";
    if (value) {
      if (typeof value === 'string') {
        formattedValue = ''
        formattedValue = `$$${value.toLowerCase().replace(/\$/g,'')}$$`;
      }
      if (Array.isArray(value)) {
        formattedValue = []
        value.forEach(element => {
          formattedValue.push(`$$${element.replace(/\$/g,'')}$$`)
        });
      }
    }
    return formattedValue;
  } catch (error) {
    return utilsCommon.handleError(error);
  }
}

exports.getWeekDays = (weekDays) => {
  try {
    let selectedWeekDays = [];
    if (weekDays && weekDays.length > 0) {
      weekDays.forEach((day) => {
            if (day.toLowerCase() === 'monday') {
              selectedWeekDays.push(1);
            } else if (day.toLowerCase() === 'tuesday') {
              selectedWeekDays.push(2);
            } else if (day.toLowerCase() === 'wednesday') {
              selectedWeekDays.push(3);
            } else if (day.toLowerCase() === 'thursday') {
              selectedWeekDays.push(4);
            } else if (day.toLowerCase() === 'friday') {
              selectedWeekDays.push(5);
            } else if (day.toLowerCase() === 'saturday') {
              selectedWeekDays.push(6);
            } else if (day.toLowerCase() === 'sunday') {
              selectedWeekDays.push(7);
            }
      });
    }
    return selectedWeekDays;
  } catch (error) {
    return utilsCommon.handleError(error);
  }
};

exports.ilikeByWords = (column, sentence) => {
  try {
    let condition = ' ';
    const words = sentence.split(' ');
    condition = ` (${column} ilike ${this.removeDollarSign(`%${words[0]}%`)}`;
    for (let i = 1; i < words.length; i++) {
      condition += ` or ${column} ilike ${this.removeDollarSign(`%${words[i]}%`)}`;
    }
    condition += ')';
    return condition;
  } catch (error) {
    return false;
  }
};

// output: and not (34 = any (group_ids))
// input: groupIDbyText({ column: 'groups_ids', value: "3551,3198", andNot: 'and not' });
exports.groupIDbyText = ({ column, value, andNot = 'and' }) => {
  try {
    if (!value) {
      return '';
    }
    let condition = '';
    const IdArr = value.toString().split(',');
    if (IdArr.length === 1) {
      condition = `'${IdArr[0].trim()}' = any (${column})`;
    }
    if (IdArr.length > 1) {
      for (let i = 0; i < IdArr.length - 1; i += 1) {
        condition += `'${IdArr[i].trim()}' = any (${column}) or `;
      }
      condition += ` '${IdArr[IdArr.length - 1].trim()}' = any (${column})`;
    }
    const finalCondition = ` ${andNot} (${condition})`;
    return finalCondition;
  } catch (error) {
    return '';
  }
};


// input: groupIDbyArray({ column: 'groups_ids', value: [3551,3198], andNot: 'and not' });
// output: and not (34 = any (group_ids))
exports.groupIDbyArray = ({ column, value, andNot = 'and' }) => {
  try {
    if (!value || value.length === 0) {
      return '';
    }
    let condition = '';
    const IdArr = value;
    if (IdArr.length === 1) {
      condition = `'${IdArr[0].trim()}' = any (${column})`;
    }
    if (IdArr.length > 1) {
      for (let i = 0; i < IdArr.length - 1; i += 1) {
        condition += `'${IdArr[i].trim()}' = any (${column}) or `;
      }
      condition += ` '${IdArr[IdArr.length - 1].trim()}' = any (${column})`;
    }
    const finalCondition = `${andNot} (${condition})`;
    return finalCondition;
  } catch (error) {
    return '';
  }
};


exports.hwsNavigatorGroupCondition = ({ column, tokenGroup }) => {
  try {
    let tokenGroupArr = [];
    let finalCondition = '';
    let line = '';
    if (tokenGroup) {
      tokenGroupArr = tokenGroup.toString().split(',').map((e) => +e);;
    }
    if (this.checkIncludeGroupId(tokenGroup)) {
      if (tokenGroupArr.length > 0) {
        for (let i = 0; i < tokenGroupArr.length; i += 1) {
          if (i < tokenGroupArr.length - 1) {
            line = `${line} '${tokenGroupArr[i]}' = any (${column}) or `;
          } else {
            line = `${line} '${tokenGroupArr[i]}' = any (${column})`;
          }
        }
        finalCondition = ` and (${line}) `
      }
    } else {
      const IdArr = intExcludeGroupArray.filter((el) => !tokenGroupArr.includes(el));
      if (IdArr.length > 0) {
        finalCondition = ` and not (ARRAY[${IdArr.join(',')}] @> ${column}) `;
      }
    }
    return finalCondition;
  } catch (error) {
    return '';
  }
};

exports.orgIDbyText = ({ column, value, andNot = 'and' }) => {
  try {
    if (!value) {
      return '';
    }
    let condition = '';
    const IdArr = value.toString().split(',');
    if (IdArr.length === 1) {
      condition = `'${IdArr[0].trim()}' = any (${column})`;
    }
    if (IdArr.length > 1) {
      for (let i = 0; i < IdArr.length - 1; i += 1) {
        condition += `'${IdArr[i].trim()}' = any (${column}) or `;
      }
      condition += ` '${IdArr[IdArr.length - 1].trim()}' = any (${column})`;
    }
    const finalCondition = ` ${andNot} (${condition})`;
    return finalCondition;
  } catch (error) {
    return '';
  }
};

exports.isEmpty = (value) => {
  try {
    if (!value) {
      return true;
    }
    
    if (Array.isArray(value) && value.length === 0) {
      return true;
    }
    
    for (const prop in value) {
      if (value.hasOwnProperty(prop)) {
        return false;
      }
    }
    
    return JSON.stringify(value) === JSON.stringify({});

  } catch (error) {
    return false;
  }
};

exports.generateRandomShortId = async () => {
  try {
    const charset = 'ABCDEFGHIJKLMNOpqrstuvwxyzPQRSTUVWXYZabcdefghijklmno0123456789';
    let randomShortId = '';
    for (let i = 0; i < 12; i += 1) {
      const randomIndex = Math.floor(Math.random() * charset.length);
      randomShortId += charset.charAt(randomIndex);
    }
    return randomShortId + new Date().getTime();
  } catch (error) {
    return `pqYKdsetse${new Date().getTime()}`;
  }
};

exports.generateShortId = async () => {
  try {
    const charset = 'ABCDEFGHIJKLMNOpqrstuvwxyzPQRSTUVWXYZabcdefghijklmno0123456789';
    let randomShortId = '';
    for (let i = 0; i < 12; i += 1) {
      const randomIndex = Math.floor(Math.random() * charset.length);
      randomShortId += charset.charAt(randomIndex);
    }
    return randomShortId;
  } catch (error) {
    return `${new Date().getTime()}`;
  }
};

exports.correctTenDigitPhoneNumber = (phone) => {
  if (!phone) {
    return null;
  }
  try {
    const cleanedNumber = phone.replace(/\D/g, '');
    // Extract the first 10 digits
    return cleanedNumber.slice(-10);
  } catch (e) {
    return null;
  }
}

exports.countryCodeFromPhone = (phone) => {
  if (!phone) {
    return '';
  }
  try {
    const cleanedNumber = phone.replace(/\D/g, '');
    return cleanedNumber.slice(0, -10);
  } catch (e) {
    return '';
  }
}

exports.getFutureDate = async (startDate, addDays) => {
  try {
    const date = new Date(startDate);
    date.setDate(date.getDay() + addDays);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  } catch (error) {
    return null;
  }
}

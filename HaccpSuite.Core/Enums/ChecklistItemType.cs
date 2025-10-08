using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace HaccpSuite.Core.Enums
{
    public enum ChecklistItemType
    {
        YesNo = 1,
        Number = 2,
        Text = 3,
        DateTime = 4,
        Temperature = 5,
        SelectOne = 6,
        SelectMany = 7,
        Checkbox = 8,
        Header = 9
    }
}

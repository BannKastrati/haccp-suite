using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace HaccpSuite.Core.Entities
{
    public class ChecklistResponse
    {
        public int Id { get; set; }
        public int RunId { get; set; }
        public ChecklistRun Run { get; set; } = default!;

        public int QuestionId { get; set; }
        public ChecklistQuestion Question { get; set; } = default!;

        // Vlera si tekst (për Yes/No = "Yes"/"No"; për MultiSelect = "opt1,opt2"; Number/Text si string)
        public string? Value { get; set; }

        // Shënime & foto (placeholder për tani)
        public string? Note { get; set; }
        public string? PhotoUrl { get; set; }

        public bool? IsCompliant { get; set; } // për Yes/No ose logjikë të thjeshtë
    }
}


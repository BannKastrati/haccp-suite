using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace HaccpSuite.Core.Entities
{
    public class VerifierAssignment
    {
        public int Id { get; set; }              
        public int VerifierUserId { get; set; }  
        public int CompanyId { get; set; }     
    }
}

